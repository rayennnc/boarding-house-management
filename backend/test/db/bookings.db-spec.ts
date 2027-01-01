import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { NodeAdapter } from '@nestjs/platform-node';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { PG_POOL } from '../../src/database/database.constants.js';
import { pgTypes } from '../../src/database/pg-types.js';
import { createTempDatabase } from './temp-database.js';

// the whole app over HTTP against a real PostgreSQL, so the races are real ones
const PROPERTY = '00000000-0000-4000-8000-0000000000a1';
const ROUNDS = 20;

interface Account {
  id: string;
  cookie: string;
}

let db: Awaited<ReturnType<typeof createTempDatabase>>;
let app: INestApplication;
let tenants: Account[];
/** room ids of A1, A2, A3 and of A4, which is not for rent */
let rooms: string[];

beforeAll(async () => {
  db = await createTempDatabase();
  const testing = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PG_POOL)
    .useValue(new Pool({ connectionString: db.url, types: pgTypes }))
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    .compile();
  app = testing.createNestApplication(new NodeAdapter());
  configureApp(app);
  await app.listen(0);

  await db.pool.query(
    `WITH owner AS (
       INSERT INTO users (name, email, role) VALUES ('Owner', 'owner@example.com', 'owner') RETURNING id
     )
     INSERT INTO properties (id, owner_id, name, address) SELECT $1, id, 'Kost', 'Jl. Contoh' FROM owner`,
    [PROPERTY],
  );
  const inserted = await db.pool.query<{ id: string }>(
    `INSERT INTO rooms (property_id, number, monthly_price, is_active)
     SELECT $1, number, 1500000, number <> 'A4'
       FROM unnest(ARRAY['A1', 'A2', 'A3', 'A4']) AS number
     RETURNING id`,
    [PROPERTY],
  );
  rooms = inserted.rows.map((row) => row.id);
  tenants = await Promise.all(
    Array.from({ length: 10 }, (_, i) => signUp(`tenant${i}@example.com`)),
  );
});

afterAll(async () => {
  await app.close();
  await db.drop();
});

beforeEach(() => db.pool.query('TRUNCATE leases CASCADE'));

const http = () => request(app.getHttpServer());

async function signUp(email: string): Promise<Account> {
  const response = await http()
    .post('/auth/sign-up')
    .send({ name: 'Budi', email, password: 'a long enough password' })
    .expect(201);
  const [cookie] = response.headers['set-cookie'] as unknown as string[];
  return { id: response.body.id, cookie: cookie!.split(';')[0]! };
}

/** a date in the property's timezone, this many days from today */
async function day(offset = 0): Promise<string> {
  const { rows } = await db.pool.query<{ day: string }>(
    `SELECT to_char((now() AT TIME ZONE timezone)::date + $1::int, 'YYYY-MM-DD') AS day FROM properties`,
    [offset],
  );
  return rows[0]!.day;
}

async function book(account: Account, roomId: string, moveIn?: string) {
  return http()
    .post('/bookings')
    .set('Cookie', account.cookie)
    .send({ roomId, moveIn: moveIn ?? (await day()) });
}

/** a pending lease written straight into the database. negative minutes: lapsed */
function hold(account: Account, roomId: string, minutes: number, on = db.pool) {
  return on.query(
    `INSERT INTO leases (room_id, tenant_id, period, monthly_price, deposit_amount, hold_expires_at)
     VALUES ($1, $2, daterange(current_date, NULL), 1500000, 1500000, now() + make_interval(mins => $3))`,
    [roomId, account.id, minutes],
  );
}

async function leases() {
  const { rows } = await db.pool.query<{ roomId: string; status: string }>(
    'SELECT room_id AS "roomId", status FROM leases ORDER BY created_at',
  );
  return rows;
}

describe('POST /bookings', () => {
  it('holds the room for 24 hours at the price of that moment', async () => {
    const before = Date.now();

    const response = await book(tenants[0]!, rooms[0]!);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      roomId: rooms[0],
      roomNumber: 'A1',
      moveIn: await day(),
      status: 'pending',
      monthlyPrice: 1_500_000,
      depositAmount: 1_500_000,
      holdExpiresAt: expect.any(String),
    });
    const hours =
      (Date.parse(response.body.holdExpiresAt) - before) / 3_600_000;
    expect(hours).toBeCloseTo(24, 1);
  });

  it.each([
    [-1, 400],
    [0, 201],
    [30, 201],
    [31, 400],
  ])(
    'answers a move-in date %i days from today with %i',
    async (days, code) => {
      const response = await book(tenants[0]!, rooms[0]!, await day(days));

      expect(response.status).toBe(code);
      expect(await leases()).toHaveLength(code === 201 ? 1 : 0);
    },
  );

  it('refuses a body that is incomplete, malformed or carries more', async () => {
    const roomId = rooms[0]!;
    const moveIn = await day();
    const bodies = [
      {},
      { roomId: 'A1', moveIn },
      { roomId, moveIn: '2027-02-30' },
      { roomId, moveIn, tenantId: tenants[1]!.id },
    ];

    for (const body of bodies) {
      await http()
        .post('/bookings')
        .set('Cookie', tenants[0]!.cookie)
        .send(body)
        .expect(400);
    }
    expect(await leases()).toEqual([]);
  });

  it('answers 404 for a room that is unknown or not for rent', async () => {
    const unknown = '00000000-0000-4000-8000-00000000ffff';

    expect((await book(tenants[0]!, unknown)).status).toBe(404);
    expect((await book(tenants[0]!, rooms[3]!)).status).toBe(404);
  });

  it('is for signed-in tenants on this origin only', async () => {
    const body = { roomId: rooms[0], moveIn: await day() };
    const owner = await signUp('boss@example.com');
    await db.pool.query(`UPDATE users SET role = 'owner' WHERE id = $1`, [
      owner.id,
    ]);

    await http().post('/bookings').send(body).expect(401);
    await http().get('/bookings').set('Cookie', owner.cookie).expect(403);
    expect((await book(owner, rooms[0]!)).status).toBe(403);
    await http()
      .post('/bookings')
      .set('Cookie', tenants[0]!.cookie)
      .set('Sec-Fetch-Site', 'cross-site')
      .send(body)
      .expect(403);
    expect(await leases()).toEqual([]);
  });

  it('answers 409 when the room is taken', async () => {
    await book(tenants[0]!, rooms[0]!);

    const response = await book(tenants[1]!, rooms[0]!);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('This room is already booked');
    expect(response.body.code).toBe('room_taken');
  });

  it('answers 409 for a second pending booking of one account', async () => {
    await book(tenants[0]!, rooms[0]!);

    const response = await book(tenants[0]!, rooms[1]!);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('You already have a pending booking');
    expect(response.body.code).toBe('already_holding');
  });

  // the web's date picker takes its limits from GET /properties
  it('accepts exactly the move-in window that GET /properties sends', async () => {
    const list = await http().get('/properties').expect(200);
    const { moveInFrom, moveInUntil } = list.body[0];
    expect([moveInFrom, moveInUntil]).toEqual([await day(), await day(30)]);

    const tooLate = await book(tenants[0]!, rooms[0]!, await day(31));

    expect(tooLate.status).toBe(400);
    expect(tooLate.body.errors).toEqual([
      { field: 'moveIn', code: 'out_of_range' },
    ]);
    expect((await book(tenants[0]!, rooms[0]!, moveInUntil)).status).toBe(201);
    expect((await book(tenants[1]!, rooms[1]!, moveInFrom)).status).toBe(201);
  });

  it('releases a lapsed hold on the room and voids its invoice', async () => {
    await hold(tenants[1]!, rooms[0]!, -1);
    await db.pool.query(
      `INSERT INTO invoices (lease_id, type, due_date, amount)
       SELECT id, 'deposit', current_date, deposit_amount FROM leases`,
    );

    expect((await book(tenants[0]!, rooms[0]!)).status).toBe(201);

    expect((await leases()).map((l) => l.status)).toEqual([
      'expired',
      'pending',
    ]);
    const invoices = await db.pool.query('SELECT status FROM invoices');
    expect(invoices.rows).toEqual([{ status: 'void' }]);
  });

  it("releases the account's own lapsed hold on another room", async () => {
    await hold(tenants[0]!, rooms[1]!, -1);

    expect((await book(tenants[0]!, rooms[0]!)).status).toBe(201);
  });
});

describe('bookings made at the same moment', () => {
  it('gives one room to exactly one of ten accounts', async () => {
    const moveIn = await day();

    for (let round = 0; round < ROUNDS; round++) {
      await db.pool.query('TRUNCATE leases CASCADE');
      const answers = await Promise.all(
        tenants.map((tenant) => book(tenant, rooms[0]!, moveIn)),
      );

      expect(answers.map((a) => a.status).sort((a, b) => a - b)).toEqual([
        201,
        ...Array<number>(9).fill(409),
      ]);
      expect(await leases()).toHaveLength(1);
    }
  });

  it('gives one account exactly one of two different rooms', async () => {
    const moveIn = await day();

    for (let round = 0; round < ROUNDS; round++) {
      await db.pool.query('TRUNCATE leases CASCADE');
      const answers = await Promise.all([
        book(tenants[0]!, rooms[0]!, moveIn),
        book(tenants[0]!, rooms[1]!, moveIn),
      ]);

      expect(answers.map((a) => a.status).sort((a, b) => a - b)).toEqual([
        201, 409,
      ]);
      expect(await leases()).toHaveLength(1);
    }
  });

  // a SELECT cannot see a row that is not committed yet. only the unique index can
  it('answers 409 for a hold that is still being written', async () => {
    const other = await db.pool.connect();
    try {
      await other.query('BEGIN');
      await hold(tenants[0]!, rooms[1]!, 60, other as unknown as Pool);

      // then() sends the request now. it has to wait for the transaction above
      const answer = book(tenants[0]!, rooms[0]!).then((response) => response);
      await vi.waitFor(async () => {
        const waiting = await db.pool.query(
          `SELECT 1 FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock'`,
        );
        expect(waiting.rows).not.toHaveLength(0);
      });
      await other.query('COMMIT');

      expect((await answer).status).toBe(409);
      expect(await leases()).toEqual([{ roomId: rooms[1], status: 'pending' }]);
    } finally {
      await other.query('ROLLBACK');
      other.release();
    }
  });

  it('is enforced by the database itself, without the application', async () => {
    await hold(tenants[0]!, rooms[0]!, 60);

    await expect(hold(tenants[0]!, rooms[1]!, 60)).rejects.toMatchObject({
      code: '23505',
      constraint: 'leases_one_pending_per_tenant',
    });
  });
});

describe('reading bookings and rooms', () => {
  it('lists only the own bookings, a lapsed one as expired', async () => {
    await hold(tenants[0]!, rooms[0]!, -1);
    await book(tenants[1]!, rooms[1]!);

    const response = await http()
      .get('/bookings')
      .set('Cookie', tenants[0]!.cookie)
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({ roomId: rooms[0], status: 'expired' }),
    ]);
  });

  it('lists a room with a lapsed hold as free', async () => {
    await hold(tenants[0]!, rooms[0]!, -1);
    await book(tenants[1]!, rooms[1]!);

    const response = await http()
      .get(`/properties/${PROPERTY}/rooms?moveIn=${await day()}`)
      .expect(200);

    expect(
      response.body.map((room: { number: string }) => room.number),
    ).toEqual(['A1', 'A3']);
  });
});

import type { INestApplication } from '@nestjs/common';
import { NodeAdapter } from '@nestjs/platform-node';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { PG_POOL } from '../../src/database/database.constants.js';
import { pgTypes } from '../../src/database/pg-types.js';
import { createTempDatabase } from './temp-database.js';

// what the public list says about rooms and dates, against a real PostgreSQL.
// the two zones are 25 hours apart, so their local dates are never the same
const EAST = '00000000-0000-4000-8000-0000000000a1';
const WEST = '00000000-0000-4000-8000-0000000000a2';
const ZONES = { [EAST]: 'Pacific/Kiritimati', [WEST]: 'Pacific/Pago_Pago' };

let db: Awaited<ReturnType<typeof createTempDatabase>>;
let app: INestApplication;

beforeAll(async () => {
  db = await createTempDatabase();
  const testing = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PG_POOL)
    .useValue(new Pool({ connectionString: db.url, types: pgTypes }))
    .compile();
  app = testing.createNestApplication(new NodeAdapter());
  await app.listen(0);

  await db.pool.query(
    `INSERT INTO users (name, email, role) VALUES ('Owner', 'owner@example.com', 'owner')`,
  );
  await db.pool.query(
    `INSERT INTO properties (id, owner_id, name, address, timezone)
     SELECT p.id, u.id, p.name, 'Jl. Contoh', p.timezone
       FROM users u,
            (VALUES ($1::uuid, 'East', $2), ($3::uuid, 'West', $4)) AS p (id, name, timezone)`,
    [EAST, ZONES[EAST], WEST, ZONES[WEST]],
  );
  // A7 is not for rent. every other room has one lease, in the state its name says
  await db.pool.query(
    `INSERT INTO rooms (property_id, number, monthly_price, is_active)
     SELECT $1, number, 1500000, number <> 'A7'
       FROM unnest(ARRAY['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']) AS number`,
    [EAST],
  );
  const leases: [string, string, number | null][] = [
    ['A2', 'pending', 60],
    ['A3', 'pending', -1],
    ['A4', 'confirmed', null],
    ['A5', 'active', null],
    ['A6', 'ended', null],
  ];
  for (const [number, status, holdMinutes] of leases) {
    await db.pool.query(
      `WITH tenant AS (
         INSERT INTO users (name, email) VALUES ('Budi', $1 || '@example.com') RETURNING id
       )
       INSERT INTO leases (room_id, tenant_id, period, status, monthly_price, hold_expires_at)
       SELECT r.id, tenant.id,
              daterange(current_date - 60,
                        CASE WHEN $2::lease_status = 'ended' THEN current_date - 30 END),
              $2::lease_status, 1500000, now() + make_interval(mins => $3::int)
         FROM rooms r, tenant
        WHERE r.number = $1`,
      [number, status, holdMinutes],
    );
  }
});

afterAll(async () => {
  await app.close();
  await db.drop();
});

const http = () => request(app.getHttpServer());

/** today in a time zone, worked out by Node and not by the database under test */
const todayIn = (timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());

describe('GET /properties/:propertyId/rooms', () => {
  it('marks each active room as available or taken', async () => {
    const response = await http().get(`/properties/${EAST}/rooms`).expect(200);

    expect(
      response.body.map(
        (room: { number: string; available: boolean }) =>
          `${room.number}:${room.available}`,
      ),
    ).toEqual([
      'A1:true',
      'A2:false',
      'A3:true',
      'A4:false',
      'A5:false',
      'A6:true',
    ]);
  });
});

describe('GET /properties', () => {
  it("sends each property's time zone and its own move-in window", async () => {
    const before = [todayIn(ZONES[EAST]), todayIn(ZONES[WEST])];
    const response = await http().get('/properties').expect(200);
    const after = [todayIn(ZONES[EAST]), todayIn(ZONES[WEST])];

    const [east, west] = response.body;
    expect([east.timezone, west.timezone]).toEqual([ZONES[EAST], ZONES[WEST]]);
    expect([before[0], after[0]]).toContain(east.moveInFrom);
    expect([before[1], after[1]]).toContain(west.moveInFrom);
    for (const property of [east, west]) {
      const days =
        (Date.parse(property.moveInUntil) - Date.parse(property.moveInFrom)) /
        86_400_000;
      expect(days).toBe(30);
    }
  });
});

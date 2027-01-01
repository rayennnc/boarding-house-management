import type { INestApplication } from '@nestjs/common';
import { NodeAdapter } from '@nestjs/platform-node';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PG_POOL } from '../src/database/database.constants.js';

const PROPERTY_ID = '00000000-0000-4000-8000-0000000000a1';
const PROPERTIES = [
  {
    id: PROPERTY_ID,
    name: 'Kost Contoh',
    address: 'Jl. Contoh No. 1',
    timezone: 'Asia/Jakarta',
    moveInFrom: '2026-12-20',
    moveInUntil: '2027-01-19',
  },
];
const ROOMS = [
  {
    id: '00000000-0000-4000-8000-0000000000b1',
    number: 'A1',
    monthlyPrice: 1_500_000,
    available: true,
  },
  {
    id: '00000000-0000-4000-8000-0000000000b2',
    number: 'A2',
    monthlyPrice: 1_750_000,
    available: false,
  },
];

// The real HTTP layer (Node adapter) runs, but the pg pool is a fake that answers by the
// kind of query. These tests cover routing, validation and status codes. The SQL itself
// is not exercised here, because there is no database.
function fakeQuery(propertyExists = true) {
  return vi.fn(async (sql: string) => {
    if (sql.includes('FROM properties WHERE id')) {
      return { rows: [{ exists: propertyExists }] };
    }
    if (sql.includes('FROM properties')) return { rows: PROPERTIES };
    if (sql.includes('FROM rooms')) return { rows: ROOMS };
    throw new Error(`Unexpected SQL in test: ${sql}`);
  });
}

let app: INestApplication | undefined;

async function startApp(query: ReturnType<typeof fakeQuery>) {
  const fakePool = {
    query,
    end: vi.fn().mockResolvedValue(undefined),
    on: vi.fn(),
  };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PG_POOL)
    .useValue(fakePool)
    .compile();
  app = moduleRef.createNestApplication(new NodeAdapter());
  await app.init();
  return app.getHttpServer();
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('GET /properties (e2e, fake pool)', () => {
  it('lists the properties', async () => {
    const server = await startApp(fakeQuery());

    await request(server).get('/properties').expect(200).expect(PROPERTIES);
  });
});

describe('GET /properties/:propertyId/rooms (e2e, fake pool)', () => {
  const path = `/properties/${PROPERTY_ID}/rooms`;

  it('lists the active rooms of an existing property', async () => {
    const query = fakeQuery();
    const server = await startApp(query);

    await request(server).get(path).expect(200).expect(ROOMS);

    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(
      expect.stringContaining('FROM rooms'),
      [PROPERTY_ID],
    );
  });

  it('asks only for rooms free from the move-in date when moveIn is given', async () => {
    const query = fakeQuery();
    const server = await startApp(query);

    await request(server)
      .get(`${path}?moveIn=2026-12-20`)
      .expect(200)
      .expect(ROOMS);

    expect(query).toHaveBeenLastCalledWith(
      expect.stringContaining('NOT EXISTS'),
      [PROPERTY_ID, '2026-12-20'],
    );
  });

  it('answers 404 for a property that does not exist, without reading rooms', async () => {
    const query = fakeQuery(false);
    const server = await startApp(query);

    await request(server)
      .get(path)
      .expect(404)
      .expect((res) => {
        expect(res.body.message).toBe('Property not found');
      });

    expect(query).toHaveBeenCalledTimes(1);
  });

  it('answers 400 for a property id that is not a UUID, without touching the database', async () => {
    const query = fakeQuery();
    const server = await startApp(query);

    await request(server).get('/properties/not-a-uuid/rooms').expect(400);

    expect(query).not.toHaveBeenCalled();
  });

  it.each([
    ['a date that does not exist', '2026-02-30'],
    ['text', 'tomorrow'],
    ['a date with a time', '2026-12-20T10:00:00Z'],
    ['an empty value', ''],
  ])(
    'answers 400 for moveIn with %s, without touching the database',
    async (_label, value) => {
      const query = fakeQuery();
      const server = await startApp(query);

      await request(server)
        .get(`${path}?moveIn=${encodeURIComponent(value)}`)
        .expect(400);

      expect(query).not.toHaveBeenCalled();
    },
  );

  it('answers 400, not 500, for a repeated moveIn parameter', async () => {
    const query = fakeQuery();
    const server = await startApp(query);

    await request(server)
      .get(`${path}?moveIn=2026-12-20&moveIn=2026-12-21`)
      .expect(400);

    expect(query).not.toHaveBeenCalled();
  });
});

import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NodeAdapter } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PG_POOL } from '../src/database/database.constants.js';

// These tests start the real HTTP layer (Node adapter) but replace the pg pool
// with a fake, so they need no database.
async function createApp(query: ReturnType<typeof vi.fn>) {
  const fakePool = {
    query,
    end: vi.fn().mockResolvedValue(undefined),
    on: vi.fn(),
  };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PG_POOL)
    .useValue(fakePool)
    .compile();
  const app = moduleRef.createNestApplication(new NodeAdapter());
  await app.init();
  return app;
}

describe('GET /health (e2e, fake pool)', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers 200 when the database is up', async () => {
    const app = await createApp(vi.fn().mockResolvedValue({ rows: [] }));

    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', database: 'up' });

    await app.close();
  });

  it('answers 503 when the database is down', async () => {
    const app = await createApp(
      vi.fn().mockRejectedValue(new Error('connection refused')),
    );

    await request(app.getHttpServer())
      .get('/health')
      .expect(503)
      .expect({ status: 'error', database: 'down' });

    await app.close();
  });
});

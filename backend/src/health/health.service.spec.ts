import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { DatabaseService } from '../database/database.service.js';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  beforeEach(() => {
    // The failure path logs an error on purpose; keep the test output clean.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports ok when the database answers', async () => {
    const database = { query: vi.fn().mockResolvedValue({ rows: [] }) };
    const service = new HealthService(database as unknown as DatabaseService);

    await expect(service.check()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
    expect(database.query).toHaveBeenCalledWith('SELECT 1');
  });

  it('throws 503 when the database fails', async () => {
    const database = {
      query: vi.fn().mockRejectedValue(new Error('connection refused')),
    };
    const service = new HealthService(database as unknown as DatabaseService);

    await expect(service.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

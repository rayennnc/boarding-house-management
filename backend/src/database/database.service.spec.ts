import type { Pool } from 'pg';
import { DatabaseService } from './database.service.js';

function setup() {
  const client = {
    query: vi.fn().mockResolvedValue({ rows: [] }),
    release: vi.fn(),
  };
  const pool = { connect: vi.fn().mockResolvedValue(client) };
  const database = new DatabaseService(pool as unknown as Pool);
  const statements = () => client.query.mock.calls.map(([text]) => text);
  return { client, database, statements };
}

describe('DatabaseService.transaction', () => {
  it('commits the work and returns its result', async () => {
    const { client, database, statements } = setup();

    await expect(
      database.transaction(async (connection) => {
        await connection.query('SELECT 1');
        return 'done';
      }),
    ).resolves.toBe('done');

    expect(statements()).toEqual(['BEGIN', 'SELECT 1', 'COMMIT']);
    expect(client.release).toHaveBeenCalledWith(undefined);
  });

  it('rolls back and rethrows when the work fails', async () => {
    const { client, database, statements } = setup();
    const failure = new Error('boom');

    await expect(
      database.transaction(() => Promise.reject(failure)),
    ).rejects.toBe(failure);

    expect(statements()).toEqual(['BEGIN', 'ROLLBACK']);
    expect(client.release).toHaveBeenCalledWith(undefined);
  });

  it('throws away a connection that cannot roll back, keeping the first error', async () => {
    const { client, database } = setup();
    const lost = new Error('connection lost');
    client.query.mockImplementation((text: string) =>
      text === 'ROLLBACK'
        ? Promise.reject(lost)
        : Promise.resolve({ rows: [] }),
    );
    const failure = new Error('boom');

    await expect(
      database.transaction(() => Promise.reject(failure)),
    ).rejects.toBe(failure);

    expect(client.release).toHaveBeenCalledWith(lost);
  });
});

import type { DatabaseService } from '../database/database.service.js';
import { PropertiesRepository } from './properties.repository.js';

const PROPERTY_ID = '00000000-0000-4000-8000-0000000000a1';
const ROWS = [
  { id: PROPERTY_ID, name: 'Kost Contoh', address: 'Jl. Contoh No. 1' },
];

function setup(rows: unknown[] = ROWS) {
  const database = { query: vi.fn().mockResolvedValue({ rows }) };
  const repository = new PropertiesRepository(
    database as unknown as DatabaseService,
  );
  const lastCall = () =>
    database.query.mock.calls[0] as unknown as [string, unknown[]?];
  return { database, repository, lastCall };
}

describe('PropertiesRepository', () => {
  describe('findAll', () => {
    it('returns the rows', async () => {
      const { repository } = setup();

      await expect(repository.findAll()).resolves.toBe(ROWS);
    });

    it('names its columns and leaves out the owner', async () => {
      const { repository, lastCall } = setup();

      await repository.findAll();
      const [sql] = lastCall();

      expect(sql).not.toContain('*');
      expect(sql).not.toContain('owner_id');
    });
  });

  describe('exists', () => {
    it('is true when the database says the property exists', async () => {
      const { repository } = setup([{ exists: true }]);

      await expect(repository.exists(PROPERTY_ID)).resolves.toBe(true);
    });

    it('is false when the database says it does not', async () => {
      const { repository } = setup([{ exists: false }]);

      await expect(repository.exists(PROPERTY_ID)).resolves.toBe(false);
    });

    it('is false when no row comes back', async () => {
      const { repository } = setup([]);

      await expect(repository.exists(PROPERTY_ID)).resolves.toBe(false);
    });

    it('passes the id as a bind parameter, never inside the SQL', async () => {
      const { repository, lastCall } = setup([{ exists: true }]);

      await repository.exists(PROPERTY_ID);
      const [sql, params] = lastCall();

      expect(params).toEqual([PROPERTY_ID]);
      expect(sql).toContain('id = $1::uuid');
      expect(sql).not.toContain(PROPERTY_ID);
    });
  });
});

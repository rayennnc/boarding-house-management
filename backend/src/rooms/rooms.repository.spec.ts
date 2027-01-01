import type { DatabaseService } from '../database/database.service.js';
import { RoomsRepository } from './rooms.repository.js';

const PROPERTY_ID = '00000000-0000-4000-8000-0000000000a1';
const MOVE_IN = '2026-12-20';
const ROWS = [
  {
    id: '00000000-0000-4000-8000-0000000000b1',
    number: 'A1',
    monthlyPrice: 1_500_000,
    available: true,
  },
];

function setup() {
  const database = { query: vi.fn().mockResolvedValue({ rows: ROWS }) };
  const repository = new RoomsRepository(
    database as unknown as DatabaseService,
  );
  const lastCall = () =>
    database.query.mock.calls[0] as unknown as [string, unknown[]];
  return { database, repository, lastCall };
}

describe('RoomsRepository', () => {
  describe('findActive', () => {
    it('returns the rows of the active rooms of the property', async () => {
      const { repository } = setup();

      await expect(repository.findActive(PROPERTY_ID)).resolves.toBe(ROWS);
    });

    it('filters by property and active flag with a bind parameter', async () => {
      const { repository, lastCall } = setup();

      await repository.findActive(PROPERTY_ID);
      const [sql, params] = lastCall();

      expect(params).toEqual([PROPERTY_ID]);
      expect(sql).toContain('r.property_id = $1::uuid');
      expect(sql).toContain('r.is_active');
      expect(sql).not.toContain(PROPERTY_ID);
    });

    it('names its columns instead of selecting *', async () => {
      const { repository, lastCall } = setup();

      await repository.findActive(PROPERTY_ID);

      expect(lastCall()[0]).not.toContain('*');
    });

    it('marks each room by the live leases from today on, property-local', async () => {
      const { repository, lastCall } = setup();

      await repository.findActive(PROPERTY_ID);
      const [sql] = lastCall();

      expect(sql).toContain('AS available');
      expect(sql).toContain("l.status IN ('pending', 'confirmed', 'active')");
      expect(sql).toContain(
        "NOT (l.status = 'pending' AND l.hold_expires_at < now())",
      );
      expect(sql).toContain('(now() AT TIME ZONE p.timezone)::date');
    });
  });

  describe('findAvailableFrom', () => {
    it('returns the rows of the rooms that are free', async () => {
      const { repository } = setup();

      await expect(
        repository.findAvailableFrom(PROPERTY_ID, MOVE_IN),
      ).resolves.toBe(ROWS);
    });

    it('passes the move-in date as a bind parameter, never inside the SQL', async () => {
      const { repository, lastCall } = setup();

      await repository.findAvailableFrom(PROPERTY_ID, MOVE_IN);
      const [sql, params] = lastCall();

      expect(params).toEqual([PROPERTY_ID, MOVE_IN]);
      expect(sql).toContain("daterange($2::date, NULL, '[)')");
      expect(sql).not.toContain(MOVE_IN);
    });

    it('lets only pending, confirmed and active leases take a room', async () => {
      const { repository, lastCall } = setup();

      await repository.findAvailableFrom(PROPERTY_ID, MOVE_IN);

      expect(lastCall()[0]).toContain(
        "l.status IN ('pending', 'confirmed', 'active')",
      );
    });

    it('ignores a pending lease whose hold has lapsed', async () => {
      const { repository, lastCall } = setup();

      await repository.findAvailableFrom(PROPERTY_ID, MOVE_IN);

      expect(lastCall()[0]).toContain(
        "NOT (l.status = 'pending' AND l.hold_expires_at < now())",
      );
    });

    it('names its columns instead of selecting *', async () => {
      const { repository, lastCall } = setup();

      await repository.findAvailableFrom(PROPERTY_ID, MOVE_IN);

      expect(lastCall()[0]).not.toContain('*');
    });
  });
});

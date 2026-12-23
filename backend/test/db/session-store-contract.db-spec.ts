import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { PgSessionStore } from '../../src/auth/pg-session-store.js';
import { DatabaseService } from '../../src/database/database.service.js';
import { createTempDatabase } from './temp-database.js';

let db: Awaited<ReturnType<typeof createTempDatabase>>;

beforeAll(async () => {
  db = await createTempDatabase();
  // the package's cases use user ids that are not UUIDs and belong to no user, so this
  // throwaway copy of the table takes any text. the rest is the real migration.
  await db.pool.query(
    `ALTER TABLE auth_sessions
       DROP CONSTRAINT auth_sessions_user_id_fkey,
       ALTER COLUMN user_id TYPE text`,
  );
});

afterAll(() => db.drop());

describe('SessionStore contract on PostgreSQL', () => {
  const cases = authenticationStoreContract(
    async () => {
      await db.pool.query('TRUNCATE auth_sessions');
      const store = new PgSessionStore(new DatabaseService(db.pool), {
        registerSource: () => undefined,
      } as never);
      return { sessions: store };
    },
    { contracts: ['sessions'], concurrent: true },
  );

  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }
});

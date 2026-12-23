import { randomUUID } from 'node:crypto';
import type { SessionRecord } from '@nestjs/authentication';
import { PgSessionStore } from '../../src/auth/pg-session-store.js';
import { DatabaseService } from '../../src/database/database.service.js';
import { UsersRepository } from '../../src/users/users.repository.js';
import { createTempDatabase } from './temp-database.js';

const NEW_USER = {
  name: 'Budi',
  email: 'budi@example.com',
  passwordHash: 'not-a-real-hash',
};

let db: Awaited<ReturnType<typeof createTempDatabase>>;
let users: UsersRepository;
let sessions: PgSessionStore;

beforeAll(async () => {
  db = await createTempDatabase();
  const database = new DatabaseService(db.pool);
  users = new UsersRepository(database);
  sessions = new PgSessionStore(database, {
    registerSource: () => undefined,
  } as never);
});

afterAll(() => db.drop());

beforeEach(() => db.pool.query('TRUNCATE users CASCADE'));

function sessionFor(userId: string): SessionRecord {
  const now = new Date();
  return {
    id: randomUUID(),
    userId,
    createdAt: now,
    expiresAt: new Date(now.getTime() + 3_600_000),
    lastActiveAt: now,
    metadata: { userAgent: 'test' },
  };
}

describe('users SQL', () => {
  it('creates a tenant and finds it by id and by email in any case', async () => {
    const user = await users.create(NEW_USER);

    expect(user).toEqual({
      id: expect.any(String),
      name: 'Budi',
      email: 'budi@example.com',
      role: 'tenant',
    });
    await expect(users.findById(user!.id)).resolves.toEqual(user);
    await expect(users.findCredentials('BUDI@Example.com')).resolves.toEqual({
      user,
      passwordHash: NEW_USER.passwordHash,
    });
  });

  it('returns null for an email that differs only in case', async () => {
    await users.create(NEW_USER);

    await expect(
      users.create({ ...NEW_USER, email: 'Budi@Example.com' }),
    ).resolves.toBeNull();
  });

  it('lets exactly one of two sign-ups with the same email win', async () => {
    const results = await Promise.all([
      users.create(NEW_USER),
      users.create(NEW_USER),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe('auth_sessions table', () => {
  it('keeps a session of a real user and drops it with the user', async () => {
    const user = await users.create(NEW_USER);
    const session = sessionFor(user!.id);

    await sessions.createSession(session);
    await expect(sessions.getSession(session.id)).resolves.toEqual(session);

    await db.pool.query('DELETE FROM users WHERE id = $1', [user!.id]);
    await expect(sessions.getSession(session.id)).resolves.toBeUndefined();
  });

  it('refuses a session for a user that does not exist', async () => {
    await expect(
      sessions.createSession(sessionFor(randomUUID())),
    ).rejects.toMatchObject({ code: '23503' });
  });
});

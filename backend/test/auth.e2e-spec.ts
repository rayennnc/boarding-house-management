import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { NodeAdapter } from '@nestjs/platform-node';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PgSessionStore } from '../src/auth/pg-session-store.js';
import { configureApp } from '../src/configure-app.js';
import { PG_POOL } from '../src/database/database.constants.js';
import type { User } from '../src/users/user.js';
import {
  UsersRepository,
  type NewUser,
} from '../src/users/users.repository.js';

// The real app on the Node adapter with three things swapped: users live in memory,
// sessions use the package's in-memory store, and scrypt runs at a low cost. The SQL
// is tested separately against PostgreSQL (test/db).
class InMemoryUsers {
  readonly rows: (User & { passwordHash: string })[] = [];

  findById(id: string) {
    const row = this.rows.find((user) => user.id === id);
    return Promise.resolve(row ? toUser(row) : null);
  }

  findCredentials(email: string) {
    const row = this.rows.find((user) => user.email === email);
    return Promise.resolve(
      row ? { user: toUser(row), passwordHash: row.passwordHash } : null,
    );
  }

  create(input: NewUser) {
    if (this.rows.some((user) => user.email === input.email)) {
      return Promise.resolve(null);
    }
    const row = {
      id: `00000000-0000-4000-8000-${String(this.rows.length).padStart(12, '0')}`,
      role: 'tenant' as const,
      ...input,
    };
    this.rows.push(row);
    return Promise.resolve(toUser(row));
  }
}

function toUser({ id, name, email, role }: User): User {
  return { id, name, email, role };
}

const USER = {
  name: 'Budi',
  email: 'budi@example.com',
  password: 'a long enough password',
};
const WRONG = { email: USER.email, password: 'not the password at all' };
const MINUTE = 60_000;

let app: INestApplication;
let users: InMemoryUsers;

async function startApp({ pgSessions = false } = {}) {
  const query = vi.fn().mockResolvedValue({ rows: [], rowCount: 0 });
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PG_POOL)
    .useValue({ query, end: vi.fn(), on: vi.fn() })
    .overrideProvider(UsersRepository)
    .useValue(users)
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }));
  // Without the pg store registered, the package keeps sessions in memory.
  if (!pgSessions) {
    builder = builder.overrideProvider(PgSessionStore).useValue({});
  }
  app = (await builder.compile()).createNestApplication(new NodeAdapter());
  configureApp(app);
  await app.init();
  return { query };
}

beforeEach(async () => {
  users = new InMemoryUsers();
  await startApp();
});

afterEach(async () => {
  vi.useRealTimers();
  await app.close();
});

const http = () => request(app.getHttpServer());
const signUp = (body: object = USER) => http().post('/auth/sign-up').send(body);
const signIn = (body: object) => http().post('/auth/sign-in').send(body);
const me = (cookie: string) => http().get('/me').set('Cookie', cookie);
const setCookie = (res: request.Response) =>
  (res.headers['set-cookie'] as unknown as string[])[0]!;
/** The `name=value` part, as a browser would send it back. */
const sessionCookie = (res: request.Response) => setCookie(res).split(';')[0]!;

describe('POST /auth/sign-up (e2e)', () => {
  it('creates a tenant, signs them in and keeps the hash private', async () => {
    const res = await signUp({
      ...USER,
      email: '  Budi@Example.COM ',
    }).expect(201);

    expect(res.body).toEqual({
      id: expect.any(String),
      name: 'Budi',
      email: 'budi@example.com',
      role: 'tenant',
    });
    expect(users.rows[0]?.passwordHash).toMatch(/^\$scrypt\$/);
    const cookie = setCookie(res);
    expect(cookie).toMatch(/^__Host-sid=/);
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) {
      expect(cookie).toContain(part);
    }
    await me(sessionCookie(res)).expect(200, res.body);
  });

  it('answers 409 for an email that differs only in case', async () => {
    await signUp().expect(201);

    await signUp({ ...USER, email: 'BUDI@example.com' }).expect(409);

    expect(users.rows).toHaveLength(1);
  });

  it('answers 400 for a role and creates nobody', async () => {
    const res = await signUp({ ...USER, role: 'owner' }).expect(400);

    expect(res.body.errors).toEqual([{ field: '', code: 'unrecognized_keys' }]);
    expect(users.rows).toHaveLength(0);
  });

  it('names the bad field without echoing the password', async () => {
    const res = await signUp({ ...USER, password: 'short secret!!' }).expect(
      400,
    );

    expect(res.body.message).toEqual([
      'password: must be at least 15 characters',
    ]);
    expect(res.body.errors).toEqual([{ field: 'password', code: 'too_short' }]);
    expect(JSON.stringify(res.body)).not.toContain('short secret');
  });

  it('refuses a common password in any letter case', async () => {
    const res = await signUp({ ...USER, password: 'PasswordPassword' }).expect(
      400,
    );

    expect(res.body.message).toEqual([
      'password: is a commonly used password; try several unrelated words',
    ]);
    expect(res.body.errors).toEqual([
      { field: 'password', code: 'common_password' },
    ]);
    expect(users.rows).toHaveLength(0);
  });

  // the web translates these codes, so renaming one is a change of the API
  it.each([
    ['name', 'too_short', { name: '  ' }],
    ['name', 'too_long', { name: 'a'.repeat(101) }],
    ['name', 'control_characters', { name: 'Bu\u0000di' }],
    ['name', 'no_visible_character', { name: '...' }],
    ['email', 'invalid_format', { email: 'budi@localhost' }],
    [
      'email',
      'too_long',
      {
        email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}`,
      },
    ],
    ['password', 'too_long', { password: 'a'.repeat(129) }],
    [
      'password',
      'context_word',
      { name: 'Budi Santoso', password: 'BudiSantoso2026' },
    ],
  ])('names the problem with %s as %s', async (field, code, change) => {
    const res = await signUp({ ...USER, ...change }).expect(400);

    // the first entry of a field is the one the web shows
    expect(res.body.errors[0]).toEqual({ field, code });
  });

  it('is not held back by the per-account limit', async () => {
    for (let attempt = 0; attempt < 7; attempt++) {
      await signUp({ ...USER, password: 'short' }).expect(400);
    }
  });
});

describe('POST /auth/sign-in (e2e)', () => {
  beforeEach(async () => {
    await signUp().expect(201);
  });

  it('signs in with the email in any case', async () => {
    const res = await signIn({
      email: 'Budi@Example.com',
      password: USER.password,
    }).expect(200);

    expect(res.body).toMatchObject({ email: USER.email });
    await me(sessionCookie(res)).expect(200);
  });

  it('answers a wrong password and an unknown email the same way', async () => {
    const wrong = await signIn(WRONG).expect(401);
    const unknown = await signIn({
      email: 'nobody@example.com',
      password: USER.password,
    }).expect(401);

    expect(unknown.body).toEqual(wrong.body);
  });

  it('keeps the password case-sensitive', async () => {
    await signIn({
      email: USER.email,
      password: USER.password.toUpperCase(),
    }).expect(401);
  });

  it.each([
    [
      'decomposed accents',
      'café au lait à côté'.normalize('NFC'),
      'café au lait à côté'.normalize('NFD'),
    ],
    ['fullwidth letters', 'kopi tubruk pagi', 'ｋｏｐｉ ｔｕｂｒｕｋ ｐａｇｉ'],
  ])('takes %s for the same password', async (_label, chosen, typed) => {
    expect(typed).not.toBe(chosen);
    const email = 'sari@example.com';
    await signUp({ ...USER, email, password: chosen }).expect(201);

    await signIn({ email, password: typed }).expect(200);
  });

  it('answers 429 after five attempts for one email, not for others', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await signIn(WRONG).expect(401);
    }

    const blocked = await signIn(WRONG).expect(429);
    expect(blocked.headers['retry-after-account']).toBeDefined();
    // Case and spaces do not make it another account.
    await signIn({ ...WRONG, email: ' BUDI@EXAMPLE.COM ' }).expect(429);
    // Even the right password has to wait.
    await signIn({ email: USER.email, password: USER.password }).expect(429);
    await signIn({ ...WRONG, email: 'nobody@example.com' }).expect(401);
  });
});

describe('sessions (e2e)', () => {
  it('requires a session for /me', async () => {
    await http().get('/me').expect(401);
    await me('__Host-sid=made-up').expect(401);
  });

  it('ends the session on sign-out', async () => {
    const cookie = sessionCookie(await signUp().expect(201));

    await http().post('/auth/sign-out').set('Cookie', cookie).expect(204);

    await me(cookie).expect(401);
  });

  it('drops the previous session when the browser signs in again', async () => {
    const first = sessionCookie(await signUp().expect(201));

    const second = sessionCookie(
      await signIn({ email: USER.email, password: USER.password })
        .set('Cookie', first)
        .expect(200),
    );

    await me(first).expect(401);
    await me(second).expect(200);
  });

  it('ends a session after 30 minutes without activity', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const cookie = sessionCookie(await signUp().expect(201));

    vi.setSystemTime(start + 29 * MINUTE);
    await me(cookie).expect(200);

    vi.setSystemTime(start + 60 * MINUTE);
    await me(cookie).expect(401);
  });

  it('ends a session 8 hours after sign-in, however active', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const cookie = sessionCookie(await signUp().expect(201));

    for (let minute = 25; minute < 8 * 60; minute += 25) {
      vi.setSystemTime(start + minute * MINUTE);
      await me(cookie).expect(200);
    }

    vi.setSystemTime(start + 8 * 60 * MINUTE + 1000);
    await me(cookie).expect(401);
  });
});

describe('cross-origin requests (e2e)', () => {
  it.each([
    ['Origin', 'https://evil.example'],
    ['Sec-Fetch-Site', 'cross-site'],
  ])('refuses a form post with %s: %s', async (header, value) => {
    await signUp().type('form').set(header, value).expect(403);

    expect(users.rows).toHaveLength(0);
  });
});

describe('session storage (e2e)', () => {
  // Everything above runs on the in-memory store. This checks the real wiring.
  it('writes sessions through PgSessionStore', async () => {
    await app.close();
    const { query } = await startApp({ pgSessions: true });

    await signUp().expect(201);

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO auth_sessions'),
      expect.any(Array),
    );
  });
});

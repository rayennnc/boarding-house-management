import type { DatabaseService } from '../database/database.service.js';
import { UsersRepository } from './users.repository.js';

const USER = {
  id: '00000000-0000-4000-8000-0000000000c1',
  name: 'Budi',
  email: 'budi@example.com',
  role: 'tenant' as const,
};
const NEW_USER = { name: USER.name, email: USER.email, passwordHash: 'hash' };

function setup(query = vi.fn().mockResolvedValue({ rows: [USER] })) {
  const repository = new UsersRepository({
    query,
  } as unknown as DatabaseService);
  return { repository, query };
}

const pgError = (code: string, constraint: string) =>
  Object.assign(new Error('pg error'), { code, constraint });

describe('UsersRepository', () => {
  it('reads a user by id without the password hash', async () => {
    const { repository, query } = setup();

    await expect(repository.findById(USER.id)).resolves.toEqual(USER);

    expect(query.mock.calls[0]?.[0]).not.toContain('password_hash');
  });

  it('returns null for an unknown id or email', async () => {
    const { repository } = setup(vi.fn().mockResolvedValue({ rows: [] }));

    await expect(repository.findById(USER.id)).resolves.toBeNull();
    await expect(repository.findCredentials(USER.email)).resolves.toBeNull();
  });

  it('finds credentials by lower(email) and keeps the hash apart', async () => {
    const { repository, query } = setup(
      vi.fn().mockResolvedValue({ rows: [{ ...USER, passwordHash: 'hash' }] }),
    );

    await expect(repository.findCredentials(USER.email)).resolves.toEqual({
      user: USER,
      passwordHash: 'hash',
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('lower(email) = lower($1)'),
      [USER.email],
    );
  });

  it('never sends a role when creating a user', async () => {
    const { repository, query } = setup();

    await repository.create(NEW_USER);

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'INSERT INTO users (name, email, password_hash) VALUES',
      ),
      [USER.name, USER.email, 'hash'],
    );
  });

  it('returns null when the email is already registered', async () => {
    const { repository } = setup(
      vi.fn().mockRejectedValue(pgError('23505', 'users_email_key')),
    );

    await expect(repository.create(NEW_USER)).resolves.toBeNull();
  });

  it('passes other database errors on', async () => {
    const { repository } = setup(
      vi.fn().mockRejectedValue(pgError('23505', 'users_pkey')),
    );

    await expect(repository.create(NEW_USER)).rejects.toThrow('pg error');
  });
});

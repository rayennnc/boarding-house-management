import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { User } from './user.js';

// named columns (never *) so password hash only leaves through findCredentials()
const COLUMNS = 'id, name, email, role';

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
}

export interface Credentials {
  user: User;
  /** null for an account without a password */
  passwordHash: string | null;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(id: string): Promise<User | null> {
    const { rows } = await this.database.query<User>(
      `SELECT ${COLUMNS} FROM users WHERE id = $1::uuid`,
      [id],
    );
    return rows[0] ?? null;
  }

  async findCredentials(email: string): Promise<Credentials | null> {
    // matches the unique index on lower(email), whatever case the row was stored in
    const { rows } = await this.database.query<
      User & { passwordHash: string | null }
    >(
      `SELECT ${COLUMNS}, password_hash AS "passwordHash" FROM users WHERE lower(email) = lower($1)`,
      [email],
    );
    if (!rows[0]) return null;
    const { passwordHash, ...user } = rows[0];
    return { user, passwordHash };
  }

  /** creates a tenant (the column default), or returns null when the email is taken */
  async create({ name, email, passwordHash }: NewUser): Promise<User | null> {
    try {
      const { rows } = await this.database.query<User>(
        `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
        [name, email, passwordHash],
      );
      return rows[0]!;
    } catch (error) {
      if (isDuplicateEmail(error)) return null;
      throw error;
    }
  }
}

function isDuplicateEmail(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505' &&
    'constraint' in error &&
    error.constraint === 'users_email_key'
  );
}

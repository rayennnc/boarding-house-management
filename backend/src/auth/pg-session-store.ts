import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type MfaState,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { DatabaseService } from '../database/database.service.js';

interface SessionRow {
  id: string;
  user_id: string;
  created_at: Date;
  expires_at: Date;
  last_active_at: Date;
  mfa: MfaState | null;
  metadata: Record<string, unknown> | null;
}

const COLUMNS =
  'id, user_id, created_at, expires_at, last_active_at, mfa, metadata';

/** optional fields come back absent, never null, as the SessionStore contract requires */
function toRecord(row: SessionRow): SessionRecord {
  const record: SessionRecord = {
    id: row.id,
    userId: row.user_id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    lastActiveAt: row.last_active_at,
  };
  if (row.mfa !== null) record.mfa = row.mfa;
  if (row.metadata !== null) record.metadata = row.metadata;
  return record;
}

/**
 * sessions in the auth_sessions table. the id is the hash of the cookie's token, never
 * the token itself. every method is one statement, because the contract's race rules
 * (a touch must not revive a deleted session, only one of two deletes wins) rest on a
 * single conditional write each.
 */
@Injectable()
export class PgSessionStore implements SessionStore {
  constructor(
    private readonly database: DatabaseService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const { rows } = await this.database.query<SessionRow>(
      `SELECT ${COLUMNS} FROM auth_sessions WHERE id = $1`,
      [id],
    );
    return rows[0] && toRecord(rows[0]);
  }

  async createSession(record: SessionRecord): Promise<void> {
    // also prunes sessions past their absoulte expiry, judged by the same clock
    await this.database.query(
      `WITH pruned AS (DELETE FROM auth_sessions WHERE expires_at <= $3)
            INSERT INTO auth_sessions (${COLUMNS})
            VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        record.id,
        record.userId,
        record.createdAt,
        record.expiresAt,
        record.lastActiveAt,
        record.mfa ?? null,
        record.metadata === undefined ? null : JSON.stringify(record.metadata),
      ],
    );
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    // forward only, and only an existing row: never recreates a deleted sessions
    await this.database.query(
      `UPDATE auth_sessions SET last_active_at = $2 WHERE id = $1 AND last_active_at < $2`,
      [id, lastActiveAt],
    );
  }

  async deleteSession(id: string): Promise<boolean> {
    const result = await this.database.query(
      `DELETE FROM auth_sessions WHERE id = $1`,
      [id],
    );
    return result.rowCount === 1;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const { rows } = await this.database.query<SessionRow>(
      `SELECT ${COLUMNS} FROM auth_sessions WHERE user_id = $1`,
      [userId],
    );
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.database.query(`DELETE FROM auth_sessions WHERE user_id = $1`, [
      userId,
    ]);
  }
}

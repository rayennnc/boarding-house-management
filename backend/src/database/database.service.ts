import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import type { Pool, QueryResult, QueryResultRow } from 'pg';
import { PG_POOL } from './database.constants.js';

/**
 * Thin wrapper around the pg connection pool. Queries are plain SQL with
 * $1, $2 placeholders, as in db/queries/kost_queries.sql.
 */
@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  query<Row extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<Row>> {
    return this.pool.query<Row>(text, params);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

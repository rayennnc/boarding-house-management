import { Logger, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from './database.constants.js';
import { DatabaseService } from './database.service.js';
import { pgTypes } from './pg-types.js';

const logger = new Logger('Database');

@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: (): Pool => {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error(
            'DATABASE_URL is not set. Copy .env.example to .env and fill it in.',
          );
        }
        const pool = new Pool({ connectionString, types: pgTypes });
        // An idle client can emit an error (for example when the server restarts).
        // Without a listener, Node.js would treat it as an unhandled error and crash.
        pool.on('error', (error) => {
          logger.error(`Idle client error: ${error.message}`);
        });
        return pool;
      },
    },
    DatabaseService,
  ],
  exports: [DatabaseService],
})
export class DatabaseModule {}

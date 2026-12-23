import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// tests of the SQL against a real PostgreSQL. DATABASE_URL comes from .env. each test
// file creates its own temporary database and drops it, so existing data is not touched.
//
//   npx vitest run --config vitest.config.db.ts
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/db/**/*.db-spec.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
  } ,
});

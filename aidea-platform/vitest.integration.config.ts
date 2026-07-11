import { defineConfig } from 'vitest/config';
import path from 'path';

// Separate config for M.3 integration tests — these hit a real Postgres DB (via
// DATABASE_URL) and must never run as part of the fast unit-test suite (vitest.config.ts
// explicitly excludes tests/integration/**). Run with:
//   node --env-file=.env.local node_modules/.bin/vitest run --config vitest.integration.config.ts
// or `npm run test:integration` if DATABASE_URL is already exported in the shell/CI env.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 90_000,
    hookTimeout: 90_000,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
});

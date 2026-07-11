import { configDefaults, defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    // Default vitest discovery only matches *.test.*/*.spec.* files. The M.5 agent
    // evals harness (evals/run-evals.ts) intentionally doesn't follow that naming
    // convention (matching the implementation-plan spec's literal filename), so it
    // needs to be added to the include glob explicitly. It's still a no-op file
    // discovery addition — the suite inside is skipped unless CI_RUN_EVALS=true.
    include: ['**/*.{test,spec}.?(c|m)[jt]s?(x)', 'evals/run-evals.ts'],
    // Integration tests (M.3) need a real DATABASE_URL and are run separately via
    // `npm run test:integration` (vitest.integration.config.ts) — excluded here so
    // `npm test`/`npm run test:coverage` never fail on a missing DB connection.
    exclude: [...configDefaults.exclude, 'tests/integration/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['modules/**/service/**', 'lib/**'],
      exclude: ['lib/ai/prompts/**'],
      thresholds: {
        // M.7 critical-module targets — narrower globs are matched first by v8's
        // coverage tool, so these override the catch-all '**' entry below for the
        // files they cover.
        'modules/maturity-index/service/**': { statements: 95, lines: 95 },
        'modules/admin-governance/service/**': { statements: 90, lines: 90 },
        'modules/prioritization/service/**': { statements: 90, lines: 90 },
        'modules/simulator/service/**': { statements: 90, lines: 90 },
        'lib/auth/**': { statements: 95, lines: 95 },
        'modules/calculator/service/**': { statements: 90, lines: 90 },
      },
    },
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
});

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  ...(process.env.CI ? { workers: 1 } : {}),
  reporter: [['html'], ['list']],
  // Provisions the real Clerk E2E test org/users (idempotent) and produces one real,
  // signed-in storageState file per role under tests/e2e/.auth/ — see global-setup.ts.
  globalSetup: require.resolve('./tests/e2e/global-setup.ts'),
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'consultant',
      use: { ...devices['Desktop Chrome'], storageState: 'tests/e2e/.auth/consultant.json' },
    },
    {
      name: 'stakeholder',
      use: { ...devices['Desktop Chrome'], storageState: 'tests/e2e/.auth/stakeholder.json' },
    },
    {
      name: 'reviewer',
      use: { ...devices['Desktop Chrome'], storageState: 'tests/e2e/.auth/reviewer.json' },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});

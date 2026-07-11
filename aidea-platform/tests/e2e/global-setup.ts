/**
 * Playwright global setup — builds one real, authenticated Clerk browser session per
 * E2E role (consultant / stakeholder / reviewer) and saves it as storageState JSON, so
 * the 7 journey specs can start already signed in (see playwright.config.ts projects).
 *
 * These are REAL Clerk sessions against the dev Clerk instance configured by
 * CLERK_SECRET_KEY / NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in .env.local — nothing here is
 * mocked. Safe to re-run: provisionClerkFixtures() is idempotent (find-by-email-first),
 * and each run simply overwrites the storageState files with a fresh session.
 *
 * How sign-in works without a password/email-verification prompt: Clerk's own
 * `clerk.signIn({ page, emailAddress })` helper (from @clerk/testing/playwright) looks up
 * the user by email via the Backend API, mints a short-lived sign-in *ticket* for them,
 * and completes the "ticket" strategy client-side — this is the officially documented way
 * to get a real session in a test browser without re-entering credentials or triggering
 * Clerk's "new device" email-verification step (which a real password sign-in from a
 * fresh Playwright browser context does trigger, since Clerk correctly treats a bot's
 * headless browser as we would treat any new device — confirmed by driving the actual
 * `/sign-in` UI by hand during development of this file).
 *
 * Rotate/regenerate fixtures: delete tests/e2e/.clerk-test-users.json (and optionally the
 * "AIDEA E2E Fixtures" org + its 3 e2e-* users from the Clerk dashboard) then re-run
 * `npx playwright test` — global setup re-provisions everything automatically. To force
 * fresh sessions without touching the users, just delete tests/e2e/.auth/*.json.
 */
import { chromium, type FullConfig } from '@playwright/test';
import { clerkSetup, clerk } from '@clerk/testing/playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { provisionClerkFixtures, type RoleKey } from './provision-clerk-fixtures';

const AUTH_DIR = path.join(__dirname, '.auth');

export default async function globalSetup(config: FullConfig): Promise<void> {
  // Fetches/caches a Clerk Testing Token for this run so Clerk's bot-detection doesn't
  // block the automated browser sessions created below.
  await clerkSetup();

  const fixtures = await provisionClerkFixtures();

  mkdirSync(AUTH_DIR, { recursive: true });

  const baseURL =
    config.projects[0]?.use?.baseURL ?? process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';

  const browser = await chromium.launch();

  try {
    for (const role of Object.keys(fixtures.users) as RoleKey[]) {
      const user = fixtures.users[role];
      const context = await browser.newContext();
      const page = await context.newPage();

      // Must navigate to a non-protected Clerk-loading page before clerk.signIn — it
      // needs window.Clerk to exist and be loaded.
      await page.goto(`${baseURL}/sign-in`);
      await page.waitForFunction(() => (window as any).Clerk !== undefined);
      await page.waitForFunction(() => (window as any).Clerk?.loaded === true);

      await clerk.signIn({ page, emailAddress: user.email });

      // Land on a real app route so the org context (single-org auto-select) resolves
      // and resolveAuthContext()'s auto-provisioning fires before we snapshot state.
      await page.goto(`${baseURL}/dashboard`);
      await page.waitForLoadState('networkidle');

      const currentUrl = page.url();
      if (currentUrl.includes('/no-org')) {
        throw new Error(
          `E2E fixture user ${user.email} landed on /no-org after sign-in — it has no active ` +
            'Clerk organization membership. Check tests/e2e/provision-clerk-fixtures.ts.',
        );
      }
      if (currentUrl.includes('/sign-in')) {
        throw new Error(
          `E2E fixture user ${user.email} was redirected back to /sign-in — the session did ` +
            'not authenticate. Re-run tests/e2e/provision-clerk-fixtures.ts and retry.',
        );
      }

      await context.storageState({ path: path.join(AUTH_DIR, `${role}.json`) });
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

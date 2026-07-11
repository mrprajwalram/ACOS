import { test, expect } from '@playwright/test';

// Temporary smoke spec used only to trigger Playwright's globalSetup during Phase 4
// auth-infra verification. Safe to delete once the real 7 journey specs land.
test('noop: authenticated session lands on dashboard, not sign-in/no-org', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).not.toHaveURL(/\/sign-in/);
  await expect(page).not.toHaveURL(/\/no-org/);
});

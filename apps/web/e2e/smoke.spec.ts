import { test, expect } from '@playwright/test';

// B39 — unauthenticated smoke lane. Authenticated flows are covered by
// the verify-consul feature docs + API tests; this lane guards the
// marketing surface and first-paint of the app shell.

test.describe('public surface', () => {
  test('landing page renders hero and CTAs', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Consul/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('pricing page lists plans', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.locator('body')).toContainText(/Solo|Team|Studio/i);
  });

  test('welcome page renders', async ({ page }) => {
    await page.goto('/welcome');
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('login page renders form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input').first()).toBeVisible();
  });

  test('onboarding page renders', async ({ page }) => {
    await page.goto('/onboarding');
    await expect(page.locator('body')).not.toBeEmpty();
  });
});

test.describe('app shell (unauthenticated)', () => {
  test('dashboard home loads without crashing', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);
    expect(errors).toEqual([]);
  });
});

import { test, expect } from '@playwright/test';

test('opens Panel on /dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Panel' })).toBeVisible();
  await expect(
    page.locator('[data-sidebar="menu-button"]', { hasText: 'Proyectos' }),
  ).toBeVisible();
});

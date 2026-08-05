import { test as setup, expect } from '@playwright/test';

import { LoginPage } from '../src/pages/LoginPage';

const authFile = 'storage-states/standard.json';

setup('authenticate as Tester', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('tester@bps.dev');
  await expect(page).toHaveURL(/\/dashboard/);
  await page.context().storageState({ path: authFile });
});

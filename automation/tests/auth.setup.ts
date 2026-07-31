import { test as setup, expect } from '@playwright/test';
import path from 'path';

import { LoginPage } from '../src/pages/LoginPage';

const authFile = path.join(__dirname, '../storage-states/standard.json');

setup('authenticate as Romina', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('rivanoff@urudatasoftware.com');
  await expect(page).toHaveURL(/\/dashboard/);
  await page.context().storageState({ path: authFile });
});

import { test, expect } from '@playwright/test';
import { freshApp } from './helpers.js';

test('welcome with dedication shows once', async ({ page }) => {
  await page.route('**/dedykacja.txt', r => r.fulfill({ contentType: 'text/plain; charset=utf-8', body: 'Dla Julki — na cały nasz 2027.' }));
  await freshApp(page, { welcomed: false });
  const dlg = page.getByRole('dialog', { name: 'Powitanie' });
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('Dla Julki — na cały nasz 2027.');
  await dlg.getByRole('button', { name: 'Zaczynamy' }).click();
  await expect(dlg).toHaveCount(0);
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.getByRole('dialog', { name: 'Powitanie' })).toHaveCount(0);
});

test('in Safari (not installed) an install hint is shown', async ({ page }) => {
  await freshApp(page);
  await expect(page.locator('.install-hint')).toContainText('Dodaj do ekranu początkowego');
});

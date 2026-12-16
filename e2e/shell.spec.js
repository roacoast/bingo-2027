import { test, expect } from '@playwright/test';
import { freshApp } from './helpers.js';

test('13 tabs, Sty..Gru and Rok', async ({ page }) => {
  await freshApp(page);
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(13);
  await expect(tabs.first()).toHaveText('Sty');
  await expect(tabs.nth(11)).toHaveText('Gru');
  await expect(tabs.last()).toHaveText('Rok');
});

test('default tab is current month in 2027', async ({ page }) => {
  await freshApp(page, { date: '2027-03-10T12:00:00' });
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Mar');
});

test('default tab is Sty before 2027', async ({ page }) => {
  await freshApp(page, { date: '2026-12-24T18:00:00' });
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Sty');
});

test('month shows 9 tiles with labels from zadania.txt and counter 0/108', async ({ page }) => {
  await page.route('**/zadania.txt', r => r.fulfill({ contentType: 'text/plain; charset=utf-8', body: '[Styczeń]\nFota z sylwestra\nHarry w śniegu' }));
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  const tiles = page.locator('.grid .tile');
  await expect(tiles).toHaveCount(9);
  await expect(tiles.nth(0)).toContainText('Fota z sylwestra');
  await expect(tiles.nth(1)).toContainText('Harry w śniegu');
  await expect(tiles.nth(2)).toContainText('Zadanie 3');
  await expect(page.locator('[data-counter]')).toHaveText('0/108');
});

test('switching tab changes month title, no horizontal page overflow', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('tab', { name: 'Gru' }).click();
  await expect(page.locator('[data-month-title]')).toHaveText('Grudzień');
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(sw).toBeLessThanOrEqual(390);
});

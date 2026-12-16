import { test, expect } from '@playwright/test';

const URL = 'http://localhost:4174/bingo-2027/';

test('under /bingo-2027/: installs, then offline shows cached tasks', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('welcomed', '1'));
  await page.goto(URL);
  await page.waitForSelector('[data-ready]');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('tab', { name: 'Sty' }).click();
  await expect(page.locator('.grid .tile').first()).toContainText('Fota testowa');
  await context.setOffline(true);
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('tab', { name: 'Sty' }).click();
  await expect(page.locator('.grid .tile').first()).toContainText('Fota testowa');
  expect(await page.evaluate(async () => !!(await caches.match('/bingo-2027/zadania.txt')))).toBe(true);
});

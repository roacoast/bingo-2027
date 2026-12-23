import { test, expect } from '@playwright/test';

test('a hanging zadania.txt does not block the grid; tasks fill in when they arrive', async ({ page }) => {
  test.setTimeout(30_000);
  let release;
  const gate = new Promise(r => { release = r; });
  await page.route('**/zadania.txt', async route => { await gate; await route.fulfill({ contentType: 'text/plain; charset=utf-8', body: '[Styczeń]\nPóźne zadanie' }); });
  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00'));
  await page.addInitScript(() => { localStorage.setItem('welcomed', '1'); localStorage.setItem('opened', '["m01"]'); });
  const t0 = Date.now();
  await page.goto('/#/m01');
  await page.waitForSelector('[data-ready]', { timeout: 4000 });
  expect(Date.now() - t0).toBeLessThan(4000);
  await expect(page.locator('.grid .tile')).toHaveCount(9);
  release();
  await expect(page.locator('.grid .tile').first()).toContainText('Późne zadanie');
});

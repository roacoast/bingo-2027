import { test, expect } from '@playwright/test';

test('works offline after first visit; cache name carries VERSION', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00'));
  await page.addInitScript(() => localStorage.setItem('opened', '["m01"]'));
  await page.goto('/#/m01');
  await page.waitForSelector('[data-ready]');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); await page.waitForSelector('[data-ready]');
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const keys = await page.evaluate(() => caches.keys());
  const version = await (await page.request.get('/sw.js')).text().then(t => t.match(/const VERSION = '([^']+)'/)[1]);
  expect(keys).toContain(`bingo-${version}`);
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await expect(page.locator('.grid .tile')).toHaveCount(9);
  expect(await page.evaluate(() => document.fonts.check('600 20px Caveat'))).toBe(true);
});

test('manifest is valid and linked', async ({ page }) => {
  await page.goto('/');
  const href = await page.getAttribute('link[rel=manifest]', 'href');
  const m = await (await page.request.get(href)).json();
  expect(m.name).toBe('Bingo 2027');
  expect(m.display).toBe('standalone');
  expect(m.icons.map(i => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(await page.getAttribute('link[rel=apple-touch-icon]', 'href')).toBe('icons/icon-180.png');
  expect(await page.getAttribute('meta[name=apple-mobile-web-app-capable]', 'content')).toBe('yes');
});

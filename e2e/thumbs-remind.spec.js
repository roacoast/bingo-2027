import { test, expect } from '@playwright/test';
import { freshApp, addPhoto } from './helpers.js';

const thumbInfo = (page, id) => page.evaluate(async (id) => {
  const { openStore } = await import('/src/store.js');
  const r = await (await openStore()).get(id);
  if (!r?.thumb) return null;
  const b = await createImageBitmap(r.thumb);
  return { w: b.width, h: b.height, smaller: r.thumb.size < r.photo.size };
}, id);

test('adding a photo stores a small thumbnail and the grid uses it', async ({ page }) => {
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  await addPhoto(page, 0);
  const t = await thumbInfo(page, 'm01-0');
  expect(Math.max(t.w, t.h)).toBeLessThanOrEqual(480);
  expect(t.smaller).toBe(true);
  const nat = await page.locator('.grid .tile img').first().evaluate(i => Math.max(i.naturalWidth, i.naturalHeight));
  expect(nat).toBeLessThanOrEqual(480);
  await expect(page.locator('.grid .tile img').first()).toHaveAttribute('loading', 'lazy');
});

test('records without thumbnails (e.g. restored) get one in the background', async ({ page }) => {
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    await s.put({ id: 'm01-4', photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, updatedAt: 1 });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect.poll(() => thumbInfo(page, 'm01-4'), { timeout: 10_000 }).not.toBeNull();
});

test('backup reminder banner appears on the main screen and opens settings', async ({ page }) => {
  await freshApp(page, { date: '2027-03-20T12:00:00', route: '#/' });
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    await s.put({ id: 'm03-0', photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, updatedAt: Date.parse('2027-03-01T12:00:00') });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  const banner = page.locator('.remind');
  await expect(banner).toContainText('kopi');
  await banner.getByRole('button', { name: 'Zrób kopię' }).click();
  await expect(page.getByRole('dialog', { name: 'Ustawienia' })).toBeVisible();
});

test('reminder can be snoozed with "Później"', async ({ page }) => {
  await freshApp(page, { date: '2027-03-20T12:00:00', route: '#/' });
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    await s.put({ id: 'm03-0', photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, updatedAt: Date.parse('2027-03-01T12:00:00') });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.remind').getByRole('button', { name: 'Później' }).click();
  await expect(page.locator('.remind')).toHaveCount(0);
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('.remind')).toHaveCount(0);
});

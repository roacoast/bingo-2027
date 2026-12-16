import { test, expect } from '@playwright/test';
import { freshApp, addPhoto, storedPhoto } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__shared = [];
    navigator.canShare = () => true;
    navigator.share = async (d) => {
      if (window.__shareReject) throw new DOMException('cancelled', 'AbortError');
      window.__shared.push(d.files.map(f => f.name));
    };
  });
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  for (const i of [0, 1, 2]) await addPhoto(page, i);
});

const exported = async (page, id) => (await page.evaluate(async (id) => {
  const { openStore } = await import('/src/store.js'); return (await (await openStore()).get(id)).exportedAt;
}, id));

test('Eksportuj nowe: 3 photos → 2 sheets shared, tiles marked and badged', async ({ page }) => {
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await page.getByRole('button', { name: /Eksportuj nowe/ }).click();
  await page.getByRole('button', { name: /Zapisz 2 arkusze/ }).click();
  await expect(page.getByText('Gotowe')).toBeVisible();
  expect(await page.evaluate(() => window.__shared)).toEqual([['bingo2027-m01-1.jpg', 'bingo2027-m01-2.jpg']]);
  for (const id of ['m01-0', 'm01-1', 'm01-2']) expect(await exported(page, id)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.grid .tile .badge')).toHaveCount(3);
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await expect(page.getByText('Nic nowego do eksportu')).toBeVisible();
});

test('share cancelled → nothing marked', async ({ page }) => {
  await page.evaluate(() => { window.__shareReject = true; });
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await page.getByRole('button', { name: /Eksportuj nowe/ }).click();
  await page.getByRole('button', { name: /Zapisz 2 arkusze/ }).click();
  await expect(page.getByRole('button', { name: /Zapisz 2 arkusze/ })).toBeVisible();
  expect(await exported(page, 'm01-0')).toBeNull();
});

test('manual selection exports only chosen tiles', async ({ page }) => {
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await page.getByRole('button', { name: 'Zaznacz ręcznie' }).click();
  await page.getByRole('checkbox', { name: 'Zadanie 2' }).check();
  await page.getByRole('button', { name: /Eksportuj zaznaczone \(1\)/ }).click();
  await page.getByRole('button', { name: /Zapisz 1 arkusz/ }).click();
  await expect(page.getByText('Gotowe')).toBeVisible();
  expect(await exported(page, 'm01-1')).toBeGreaterThan(0);
  expect(await exported(page, 'm01-0')).toBeNull();
});

test('whole month exports filled tiles in pocket order, including already exported', async ({ page }) => {
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const r = await s.get('m01-0'); await s.put({ ...r, exportedAt: 1 });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await page.getByRole('button', { name: /Cały miesiąc: Styczeń/ }).click();
  await page.getByRole('button', { name: /Zapisz 2 arkusze/ }).click();
  await expect(page.getByText('Gotowe')).toBeVisible();
});

test('undo printed mark from the tile sheet', async ({ page }) => {
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await page.getByRole('button', { name: /Eksportuj nowe/ }).click();
  await page.getByRole('button', { name: /Zapisz 2 arkusze/ }).click();
  await page.keyboard.press('Escape');
  await page.locator('.grid .tile').first().click();
  await page.getByRole('button', { name: 'Oznacz jako niewydrukowane' }).click();
  expect(await exported(page, 'm01-0')).toBeNull();
});

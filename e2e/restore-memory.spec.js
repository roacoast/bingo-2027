import { test, expect } from '@playwright/test';
import { freshApp, addPhoto } from './helpers.js';

const fullPhotoUrls = page => page.evaluate(async () => {
  // which <img> on screen shows a blob as big as a stored full photo?
  const { openStore } = await import('/src/store.js');
  const sizes = new Set((await (await openStore()).all()).filter(r => r.photo).map(r => r.photo.size));
  let n = 0;
  for (const img of document.querySelectorAll('#view img')) {
    const b = await (await fetch(img.src)).blob();
    if (sizes.has(b.size)) n++;
  }
  return n;
});

test('records without previews (just restored) never put full photos in the calendar or fan', async ({ page }) => {
  await freshApp(page, { route: '#/kalendarz' });
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    for (let i = 0; i < 4; i++) await s.put({ id: 'm01-' + i, photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, updatedAt: i, addedAt: i });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  expect(await fullPhotoUrls(page)).toBe(0);
  await page.goto('/#/'); await page.waitForSelector('[data-ready]');
  expect(await fullPhotoUrls(page)).toBe(0);
  // previews are made in the background and then show up
  await expect(page.locator('[data-fan-card] img')).toHaveCount(1, { timeout: 15_000 });
  await page.goto('/#/kalendarz'); await page.waitForSelector('[data-ready]');
  await expect(page.locator('[data-cal=m01] img')).toHaveCount(4);
  expect(await fullPhotoUrls(page)).toBe(0);
});

test('deleting a photo also drops its calendar preview and added date', async ({ page }) => {
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  await addPhoto(page, 0);
  await page.locator('.grid .tile').first().click();
  await page.getByRole('button', { name: 'Edytuj zadanie' }).click();
  await page.getByRole('textbox', { name: 'Treść zadania' }).fill('Moje');
  await page.getByRole('button', { name: 'Zapisz' }).click();   // sheet stays open on the photo view
  await page.getByRole('button', { name: 'Usuń zdjęcie' }).click();
  await page.getByRole('button', { name: 'Tak, usuń' }).click();
  const rec = await page.evaluate(async () => { const { openStore } = await import('/src/store.js'); return (await openStore()).get('m01-0'); });
  expect(rec.task).toBe('Moje');
  expect(rec.mini).toBeNull();
  expect(rec.addedAt ?? null).toBeNull();
});

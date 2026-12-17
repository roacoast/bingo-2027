import { test, expect } from '@playwright/test';
import { freshApp, addPhoto, storedPhoto } from './helpers.js';

test.beforeEach(async ({ page }) => { await freshApp(page, { date: '2027-01-05T12:00:00' }); });

test('empty tile opens sheet with camera and gallery buttons', async ({ page }) => {
  await page.locator('.grid .tile').first().click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Zrób zdjęcie' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Wybierz z galerii' })).toBeVisible();
});

test('camera input asks for the back camera', async ({ page }) => {
  await expect(page.locator('input[type=file][capture=environment]')).toHaveCount(1);
});

test('big photo is downscaled to 2400 and stored as jpeg; counter 1 z 9', async ({ page }) => {
  await addPhoto(page, 0);
  const p = await storedPhoto(page, 'm01-0');
  expect(Math.max(p.w, p.h)).toBe(2400);
  expect(p.type).toBe('image/jpeg');
  expect(p.crop.h).toBeCloseTo(1);
  await expect(page.locator('[data-month-count]')).toHaveText('1 z 9');
});

test('EXIF-rotated photo is stored upright', async ({ page }) => {
  await addPhoto(page, 1, 'e2e/fixtures/rotated.jpg');
  const p = await storedPhoto(page, 'm01-1');
  expect(p.h).toBeGreaterThan(p.w);
  // left half red, right half blue rotated 90° clockwise: top is red, bottom is blue
  expect(p.top[0]).toBeGreaterThan(200); expect(p.top[2]).toBeLessThan(60);
  expect(p.bottom[2]).toBeGreaterThan(200); expect(p.bottom[0]).toBeLessThan(60);
});

test('photo survives reload', async ({ page }) => {
  await addPhoto(page, 0);
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('.grid .tile').first().locator('img')).toBeVisible();
});

test('delete asks for confirmation then clears', async ({ page }) => {
  await addPhoto(page, 0);
  await page.locator('.grid .tile').first().click();
  await page.getByRole('button', { name: 'Usuń zdjęcie' }).click();
  await expect(page.getByText('Na pewno usunąć to zdjęcie?')).toBeVisible();
  await page.getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(page.locator('.grid .tile').first().locator('img')).toHaveCount(0);
  expect(await storedPhoto(page, 'm01-0')).toBeNull();
  await expect(page.locator('[data-month-count]')).toHaveText('0 z 9');
});

test('edit task saves override shown on the tile', async ({ page }) => {
  await page.locator('.grid .tile').nth(2).click();
  await page.getByRole('button', { name: 'Edytuj zadanie' }).click();
  await page.getByRole('textbox', { name: 'Treść zadania' }).fill('Kawa na Saskiej');
  await page.getByRole('button', { name: 'Zapisz' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.grid .tile').nth(2)).toContainText('Kawa na Saskiej');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('.grid .tile').nth(2)).toContainText('Kawa na Saskiej');
});

test('crop zoom saves a smaller crop', async ({ page }) => {
  await addPhoto(page, 0);
  const before = (await storedPhoto(page, 'm01-0')).crop;
  await page.locator('.grid .tile').first().click();
  await page.getByRole('button', { name: 'Kadruj' }).click();
  await page.getByRole('slider', { name: 'Powiększenie' }).fill('2');
  await page.getByRole('button', { name: 'Zapisz kadr' }).click();
  const after = (await storedPhoto(page, 'm01-0')).crop;
  expect(after.w).toBeCloseTo(before.w / 2, 3);
});

test('filling all 9 tiles shows BINGO once', async ({ page }) => {
  test.setTimeout(60_000);
  for (let i = 0; i < 8; i++) await addPhoto(page, i);
  await expect(page.locator('.bingo')).toHaveCount(0);
  await addPhoto(page, 8);
  await expect(page.locator('.bingo')).toBeVisible();
  await expect(page.locator('.bingo')).toContainText('BINGO');
  await page.locator('.bingo').click();
  await expect(page.locator('.bingo')).toHaveCount(0);
  await page.getByRole('button', { name: '‹ Kalendarz' }).click();
  await expect(page.locator('[data-cal=m01] .stamp')).toHaveText('BINGO');
});

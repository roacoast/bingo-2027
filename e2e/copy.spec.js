import { test, expect } from '@playwright/test';
import { freshApp } from './helpers.js';

test('Rok counter uses correct plural', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('tab', { name: 'Rok' }).click();
  await expect(page.locator('.month-head p')).toHaveText('0 zdjęć');
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    await s.put({ id: 'rok-0', photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, updatedAt: 1 });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('tab', { name: 'Rok' }).click();
  await expect(page.locator('.month-head p')).toHaveText('1 zdjęcie');
});

test('export with no photos says there are none yet', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await expect(page.getByText('Nie ma jeszcze zdjęć do eksportu.')).toBeVisible();
});

test('install hint uses the iOS share icon, not a print glyph', async ({ page }) => {
  await freshApp(page);
  await expect(page.locator('.install-hint svg')).toHaveCount(1);
  expect(await page.locator('.install-hint').innerText()).not.toContain('⎙');
});

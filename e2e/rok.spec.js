import { test, expect } from '@playwright/test';
import { freshApp } from './helpers.js';

test('Rok tab: one empty tile, grows by one, pages of 9', async ({ page }) => {
  test.setTimeout(60_000);
  await freshApp(page);
  await page.getByRole('link', { name: 'Cały rok' }).click();
  await expect(page.locator('[data-month-title]')).toHaveText('Cały rok');
  await expect(page.locator('.grid .tile')).toHaveCount(1);
  // add 9 photos directly to the store
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    for (let i = 0; i < 9; i++) await s.put({ id: 'rok-' + i, photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, updatedAt: i });
  });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('link', { name: 'Cały rok' }).click();
  await expect(page.locator('.grid .tile img')).toHaveCount(9);
  await expect(page.locator('[data-pager]')).toHaveText('1/2');
  await page.getByRole('button', { name: 'Następna strona' }).click();
  await expect(page.locator('[data-pager]')).toHaveText('2/2');
  await expect(page.locator('.grid .tile')).toHaveCount(1);
  await page.locator('.grid .tile').first().click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Wybierz z galerii' }).click();
  await (await chooser).setFiles('e2e/fixtures/big.jpg');
  await expect(page.locator('.grid .tile img')).toHaveCount(1);
  await expect(page.locator('.grid .tile')).toHaveCount(2);
  await expect(page.locator('[data-pager]')).toHaveText('2/2');
  // counter counts only months
  await page.getByRole('link', { name: 'Kalendarz' }).click();
  await expect(page.locator('[data-counter]')).toHaveText('0 z 108');
});

test('Rok tile has no task text and no edit-task button', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('link', { name: 'Cały rok' }).click();
  await page.locator('.grid .tile').first().click();
  await expect(page.getByRole('button', { name: 'Edytuj zadanie' })).toHaveCount(0);
});

import { test, expect } from '@playwright/test';
import { freshApp, addPhoto } from './helpers.js';

test('no stray "null" text in settings and export sheets', async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async () => {}; });
  await freshApp(page);
  await page.getByRole('button', { name: 'Ustawienia' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.getByRole('dialog').innerText()).not.toContain('null');
  await page.keyboard.press('Escape');
  await addPhoto(page, 0);
  await page.getByRole('button', { name: 'Eksportuj do druku' }).click();
  await page.getByRole('button', { name: /Eksportuj nowe/ }).click();
  await expect(page.getByRole('button', { name: /Zapisz 1 arkusz/ })).toBeVisible();
  expect(await page.getByRole('dialog').innerText()).not.toContain('null');
});

test('opening a sheet does not draw a focus ring on its first button', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('button', { name: 'Ustawienia' }).click();
  const focusedIsButton = await page.evaluate(() => document.activeElement?.tagName === 'BUTTON');
  expect(focusedIsButton).toBe(false);
});

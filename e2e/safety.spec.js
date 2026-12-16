import { test, expect } from '@playwright/test';
import { freshApp, addPhoto } from './helpers.js';

test('replaceAll is atomic: a bad record leaves old data untouched', async ({ page }) => {
  await page.goto('/scripts/blank.html');
  const r = await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    await s.clear();
    await s.put({ id: 'm01-0', photo: null, crop: null, task: 'A', exportedAt: null, updatedAt: 1 });
    await s.put({ id: 'm01-1', photo: null, crop: null, task: 'B', exportedAt: null, updatedAt: 1 });
    let err = null;
    try { await s.replaceAll([{ id: 'm02-0', photo: null, crop: null, task: 'C', exportedAt: null, updatedAt: 1 }, { task: 'no id' }]); } catch (e) { err = String(e); }
    const ids = (await s.all()).map(x => x.id).sort();
    await s.replaceAll([{ id: 'm05-0', photo: null, crop: null, task: 'D', exportedAt: null, updatedAt: 1 }]);
    const ok = (await s.all()).map(x => x.id);
    await s.clear();
    return { err, ids, ok };
  });
  expect(r.err).not.toBeNull();
  expect(r.ids).toEqual(['m01-0', 'm01-1']);
  expect(r.ok).toEqual(['m05-0']);
});

test('store recovers after the database connection is lost', async ({ page }) => {
  await page.goto('/scripts/blank.html');
  const r = await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    await s.clear();
    s._db().close();                       // what iOS does after long background
    await s.put({ id: 'm03-0', photo: null, crop: null, task: 'po', exportedAt: null, updatedAt: 1 });
    const got = await s.get('m03-0');
    s._db().close();
    const n = (await s.all()).length;
    await s.clear();
    return [got?.task, n];
  });
  expect(r).toEqual(['po', 1]);
});

test('restoring a backup with an invalid record shows an error and keeps current photos', async ({ page }) => {
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  await addPhoto(page, 0);
  const bad = await page.evaluate(async () => {
    const { zipSync, strToU8 } = await import('/vendor/fflate.js');
    const data = { app: 'bingo2027', version: 1, records: [{ id: '../../evil', photo: null }, { photo: null }] };
    return [...zipSync({ 'data.json': strToU8(JSON.stringify(data)) })];
  });
  await page.getByRole('button', { name: 'Ustawienia' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Przywróć z kopii' }).click();
  await (await chooser).setFiles({ name: 'zla.zip', mimeType: 'application/zip', buffer: Buffer.from(bad) });
  await expect(page.getByText('To nie jest kopia Bingo 2027')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('.grid .tile img')).toHaveCount(1);
});

test('backup failure shows an error instead of hanging', async ({ page }) => {
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  await addPhoto(page, 0);
  await page.evaluate(() => { Blob.prototype.arrayBuffer = () => Promise.reject(new Error('boom')); });
  await page.getByRole('button', { name: 'Ustawienia' }).click();
  await page.getByRole('button', { name: 'Zrób kopię zapasową' }).click();
  await expect(page.getByText('Nie udało się zrobić kopii')).toBeVisible();
});

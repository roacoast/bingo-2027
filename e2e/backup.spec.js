import { test, expect } from '@playwright/test';
import { freshApp, addPhoto, storedPhoto } from './helpers.js';

test('backup → clear → restore through settings gives identical records', async ({ page }) => {
  test.setTimeout(60_000);
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  await addPhoto(page, 0); await addPhoto(page, 1, 'e2e/fixtures/rotated.jpg');
  // task override on tile 2 (no photo) and exported flag on tile 0
  const before = await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const s = await openStore();
    await s.put({ id: 'm01-2', photo: null, crop: null, task: 'Własne zadanie', exportedAt: null, updatedAt: 7 });
    const r0 = await s.get('m01-0'); await s.put({ ...r0, exportedAt: 111 });
    const all = await s.all();
    const out = {};
    for (const r of all) out[r.id] = { crop: r.crop, task: r.task, exportedAt: r.exportedAt, size: r.photo?.size ?? 0 };
    return out;
  });
  const zip = await page.evaluate(async () => {
    const { makeBackup } = await import('/src/backup.js');
    const { openStore } = await import('/src/store.js');
    const blob = await makeBackup(await (await openStore()).all());
    return { name: blob.name, bytes: [...new Uint8Array(await blob.arrayBuffer())] };
  });
  expect(zip.name).toBe('bingo2027-kopia-2027-01-05.zip');
  await page.evaluate(async () => { const { openStore } = await import('/src/store.js'); await (await openStore()).clear(); });
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('.grid .tile img')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ustawienia' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Przywróć z kopii' }).click();
  await (await chooser).setFiles({ name: zip.name, mimeType: 'application/zip', buffer: Buffer.from(zip.bytes) });
  await page.getByRole('button', { name: 'Tak, przywróć' }).click();
  await expect(page.getByText('Przywrócono 3')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.grid .tile img')).toHaveCount(2);
  await expect(page.locator('.grid .tile').nth(2)).toContainText('Własne zadanie');
  const after = await page.evaluate(async () => {
    const { openStore } = await import('/src/store.js'); const all = await (await openStore()).all();
    const out = {};
    for (const r of all) out[r.id] = { crop: r.crop, task: r.task, exportedAt: r.exportedAt, size: r.photo?.size ?? 0 };
    return out;
  });
  expect(after).toEqual(before);
});

test('restoring a non-backup file shows an error and keeps data', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('button', { name: 'Ustawienia' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Przywróć z kopii' }).click();
  await (await chooser).setFiles('e2e/fixtures/big.jpg');
  await expect(page.getByText('To nie jest kopia Bingo 2027')).toBeVisible();
});

test('settings warns when storage is not persistent', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'storage', { value: { persist: async () => false, persisted: async () => false } }); });
  await freshApp(page);
  await page.getByRole('button', { name: 'Ustawienia' }).click();
  await expect(page.locator('.warn')).toContainText('Rób kopię zapasową co miesiąc');
});

import { test, expect } from '@playwright/test';
import { freshApp } from './helpers.js';

const TASKS = '[Styczeń]\nFota z sylwestra\nHarry w śniegu\n[Marzec]\nM1\nM2\nM3';
const put = (page, recs) => page.evaluate(async recs => {
  const { openStore } = await import('/src/store.js'); const s = await openStore();
  const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
  for (const r of recs) await s.put({ crop: { x: .2, y: 0, w: .6248, h: 1 }, task: null, exportedAt: null, photo, ...r });
}, recs);
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth);

test('opens on the start screen; nav has Start, Kalendarz, Cały rok, Druk', async ({ page }) => {
  await freshApp(page, { route: '' });
  await expect(page.locator('[data-fan]')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Nawigacja' });
  await expect(nav.getByRole('link')).toHaveText(['Start', 'Kalendarz', 'Cały rok']);
  await expect(nav.getByRole('button', { name: 'Druk' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Start' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: 'Ustawienia' })).toBeVisible();
});

test('Christmas Eve: empty fan shows the countdown; January’s tasks stay hidden', async ({ page }) => {
  await page.route('**/zadania.txt', r => r.fulfill({ contentType: 'text/plain; charset=utf-8', body: TASKS }));
  await freshApp(page, { date: '2026-12-24T18:00:00', route: '#/' });
  await expect(page.locator('[data-countdown]')).toHaveText('8 dni');
  await expect(page.locator('.task-card .task-text')).toHaveText('Styczeń otworzy się 1 stycznia');
  await expect(page.getByText('Fota z sylwestra')).toHaveCount(0);
});

test('fan: one card per month with photos (newest of each); tap opens the calendar', async ({ page }) => {
  await freshApp(page, { route: '#/' });
  await put(page, [{ id: 'm01-0', updatedAt: 1, addedAt: 1 }, { id: 'm01-3', updatedAt: 2, addedAt: 2 }, { id: 'm03-1', updatedAt: 3, addedAt: 3 }, { id: 'rok-0', updatedAt: 4, addedAt: 4 }]);
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('[data-fan-card]')).toHaveCount(2);
  await expect(page.locator('[data-fan-card]').first()).toContainText('styczeń');
  await page.locator('[data-fan]').click();
  await expect(page).toHaveURL(/#\/kalendarz$/);
  await expect(page.locator('[data-cal]')).toHaveCount(12);
});

test('12 fan cards fit on a phone without sideways scrolling', async ({ page }) => {
  await freshApp(page, { date: '2027-12-10T12:00:00', route: '#/' });
  await put(page, Array.from({ length: 12 }, (_, i) => ({ id: `m${String(i + 1).padStart(2, '0')}-0`, updatedAt: i, addedAt: i })));
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('[data-fan-card]')).toHaveCount(12);
  expect(await overflow(page)).toBeLessThanOrEqual(page.viewportSize().width);
  const box = await page.locator('[data-fan]').boundingBox();
  for (const c of await page.locator('[data-fan-card]').all()) {
    const b = await c.boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(b.y + b.height).toBeLessThanOrEqual(box.y + box.height + 2);
  }
});

test('next task: "Dodaj zdjęcie" fills that tile, then the next task moves on', async ({ page }) => {
  await page.route('**/zadania.txt', r => r.fulfill({ contentType: 'text/plain; charset=utf-8', body: TASKS }));
  await freshApp(page, { route: '#/' });
  await expect(page.locator('.task-card .task-text')).toHaveText('M1');
  await expect(page.locator('.task-card .kicker')).toHaveText('Najbliższe zadanie · marzec, 1 z 9');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Dodaj zdjęcie' }).click();
  await (await chooser).setFiles('e2e/fixtures/big.jpg');
  await expect(page.locator('.task-card .task-text')).toHaveText('M2');
  await expect(page.locator('[data-fan-card=m03]')).toHaveCount(1);
});

test('"Zrób zdjęcie" opens the camera input', async ({ page }) => {
  await freshApp(page, { route: '#/' });
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Zrób zdjęcie' }).click();
  expect(await (await chooser).element().getAttribute('capture')).toBe('environment');
});

test('calendar: current month marked, full month stamped, future months locked', async ({ page }) => {
  await freshApp(page, { route: '#/kalendarz' });
  await put(page, Array.from({ length: 9 }, (_, i) => ({ id: `m01-${i}`, updatedAt: i, addedAt: i })));
  await page.reload(); await page.waitForSelector('[data-ready]');
  await expect(page.locator('[data-cal=m03]')).toHaveClass(/now/);
  await expect(page.locator('[data-cal=m01] .stamp')).toHaveText('BINGO');
  await expect(page.locator('[data-cal=m01] .mcell img')).toHaveCount(9);
  await expect(page.locator('[data-cal=m02]')).not.toHaveClass(/locked/);
  await expect(page.locator('[data-cal=m04]')).toHaveClass(/locked/);
  await expect(page.locator('[data-counter]')).toHaveText('9 z 108');
  expect(await overflow(page)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('locked month: padlock shakes and says how long; no way in, not even by link', async ({ page }) => {
  await freshApp(page, { route: '#/kalendarz' });
  const may = page.locator('[data-cal=m05]');
  await expect(may).toHaveAttribute('aria-label', 'Maj, zamknięty do 1 maja');
  await may.click();
  await expect(may.locator('.lock-label')).toHaveText('za 52 dni');
  await expect(page).toHaveURL(/#\/kalendarz$/);
  await page.goto('/#/m05'); await page.waitForSelector('[data-ready]');
  await expect(page).toHaveURL(/#\/kalendarz$/);
  await expect(page.locator('[data-month-title]')).toHaveCount(0);
});

test('on its day the padlock opens on tap and stays open', async ({ page }) => {
  await freshApp(page, { route: '#/kalendarz', opened: false });
  const mar = page.locator('[data-cal=m03]');
  await expect(mar).toHaveClass(/ready/);
  await expect(page.locator('[data-cal=m02]')).toHaveClass(/ready/); // February never opened: still a padlock to tap
  await mar.click();
  await expect(mar).toHaveClass(/opening/);
  await expect(page.locator('[data-month-title]')).toHaveText('Marzec');
  await page.getByRole('button', { name: '‹ Kalendarz' }).click();
  await expect(page.locator('[data-cal=m03]')).not.toHaveClass(/locked/);
});

test('before 2027 everything is locked; start screen points to the padlocks', async ({ page }) => {
  await freshApp(page, { date: '2026-12-24T18:00:00', route: '#/' });
  await expect(page.locator('[data-next=locked]')).toContainText('Styczeń otworzy się 1 stycznia');
  await page.getByRole('button', { name: 'Zobacz kłódki' }).click();
  await expect(page.locator('.mcard.locked')).toHaveCount(12);
  await page.locator('[data-cal=m01]').click();
  await expect(page.locator('[data-cal=m01] .lock-label')).toHaveText('za 8 dni');
});

test('new month: start screen offers to open its padlock', async ({ page }) => {
  await freshApp(page, { date: '2027-04-01T09:00:00', route: '#/', opened: false });
  await page.getByRole('button', { name: 'Otwórz kłódkę' }).click();
  await expect(page.locator('[data-cal=m04]')).toHaveClass(/opening/);
  await expect(page.locator('[data-month-title]')).toHaveText('Kwiecień');
});

test('month: tasks from zadania.txt, arrows to neighbours, back to calendar', async ({ page }) => {
  await page.route('**/zadania.txt', r => r.fulfill({ contentType: 'text/plain; charset=utf-8', body: TASKS }));
  await freshApp(page, { date: '2027-01-05T12:00:00' });
  const tiles = page.locator('.grid .tile');
  await expect(tiles).toHaveCount(9);
  await expect(tiles.nth(0)).toContainText('Fota z sylwestra');
  await expect(tiles.nth(2)).toContainText('Zadanie 3');
  await expect(page.getByRole('button', { name: 'Poprzedni miesiąc' })).toBeDisabled();
  await page.getByRole('button', { name: 'Następny miesiąc: Luty' }).click();
  await expect(page.getByRole('dialog', { name: 'Zamknięty miesiąc' })).toContainText('Luty otworzy się 1 lutego'); // February is still in the future
  await page.getByRole('button', { name: 'Czekam' }).click();
  await expect(page.locator('[data-month-title]')).toHaveText('Styczeń');
  await page.getByRole('button', { name: '‹ Kalendarz' }).click();
  await expect(page.locator('[data-cal]')).toHaveCount(12);
  await expect(page.getByRole('link', { name: 'Kalendarz' })).toHaveAttribute('aria-current', 'page');
});

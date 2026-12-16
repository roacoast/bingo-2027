import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/'); await page.waitForSelector('[data-ready]'); });

test('3 cards → 2 JPG sheets of 1200x1800 with photo, caption and empty 2nd slot', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const { renderSheets } = await import('/src/print.js');
    const photo = await (await fetch('/e2e/fixtures/big.jpg')).blob();
    const card = (i) => ({ tab: 'm01', photo, crop: { x: .2, y: 0, w: .6248, h: 1 }, label: 'Fota z sylwestra ' + i, sub: 'styczeń 2027' });
    const files = await renderSheets([card(1), card(2), card(3)]);
    const out = [];
    for (const f of files) {
      const bmp = await createImageBitmap(f);
      const c = new OffscreenCanvas(bmp.width, bmp.height); const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
      const px = (x, y) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)];
      const dark = (x0, y0, x1, y1) => { const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 450) n++; return n; };
      out.push({ name: f.name, type: f.type, w: bmp.width, h: bmp.height,
        photo1: px(684, 474), caption1: dark(110, 200, 290, 750), slot2centre: px(600, 1326), slot2dark: dark(72, 948, 1128, 1704) });
    }
    return out;
  });
  expect(r).toHaveLength(2);
  for (const s of r) { expect(s.w).toBe(1200); expect(s.h).toBe(1800); expect(s.type).toBe('image/jpeg'); }
  expect(r[0].name).toBe('bingo2027-m01-1.jpg');
  expect(r[1].name).toBe('bingo2027-m01-2.jpg');
  expect(r[0].photo1.some(v => v < 200)).toBe(true);          // photo is there
  expect(r[0].caption1).toBeGreaterThan(200);                   // caption text drawn
  expect(r[0].slot2dark).toBeGreaterThan(1000);                 // first sheet has 2 cards
  expect(r[1].slot2centre.every(v => v > 245)).toBe(true);      // second sheet: slot 2 empty white
  expect(r[1].slot2dark).toBe(0);                               // and no cut marks / ink there
});

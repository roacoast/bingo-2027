// route: hash to open; default = the board of the date's month (January before 2027). Pass '#/' for the start screen.
// opened: padlocks of available months already tapped open (default), so tests land on the board.
export async function freshApp(page, { date = '2027-03-10T12:00:00', welcomed = true, route, opened = true } = {}) {
  const d = new Date(date);
  route ??= d.getFullYear() === 2027 ? `#/m${String(d.getMonth() + 1).padStart(2, '0')}` : '#/m01';
  await page.clock.setFixedTime(new Date(date));
  await page.addInitScript((w) => { if (w) localStorage.setItem('welcomed', '1'); else if (!sessionStorage.getItem('seen')) { localStorage.removeItem('welcomed'); sessionStorage.setItem('seen', '1'); } }, welcomed);
  if (opened) await page.addInitScript(() => { if (!localStorage.getItem('opened')) localStorage.setItem('opened', JSON.stringify(Array.from({ length: 12 }, (_, i) => 'm' + String(i + 1).padStart(2, '0')))); });
  await page.goto('/' + route);
  await page.waitForSelector('[data-ready]');
}

export async function addPhoto(page, tileIndex, file = 'e2e/fixtures/big.jpg', button = 'Wybierz z galerii') {
  await page.locator('.grid .tile').nth(tileIndex).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: button }).click();
  await (await chooser).setFiles(file);
  await page.locator('.grid .tile').nth(tileIndex).locator('img').waitFor();
}

export async function storedPhoto(page, id) {
  return page.evaluate(async (id) => {
    const { openStore } = await import('/src/store.js');
    const rec = await (await openStore()).get(id);
    if (!rec?.photo) return null;
    const bmp = await createImageBitmap(rec.photo);
    const c = new OffscreenCanvas(bmp.width, bmp.height); const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
    const px = (x, y) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)];
    return { w: bmp.width, h: bmp.height, type: rec.photo.type, crop: rec.crop, task: rec.task, top: px(bmp.width / 2, 5), bottom: px(bmp.width / 2, bmp.height - 5) };
  }, id);
}

export async function freshApp(page, { date = '2027-03-10T12:00:00', welcomed = true } = {}) {
  await page.clock.setFixedTime(new Date(date));
  await page.addInitScript((w) => { if (w) localStorage.setItem('welcomed', '1'); }, welcomed);
  await page.goto('/');
  await page.waitForSelector('[data-ready]');
}

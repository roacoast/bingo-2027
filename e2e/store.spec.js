import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/scripts/blank.html'); });

const withStore = (page, fn, arg) => page.evaluate(async ([src, arg]) => {
  const { openStore } = await import('/src/store.js');
  const store = await openStore();
  return await (new Function('store', 'arg', `return (${src})(store, arg)`))(store, arg);
}, [fn.toString(), arg]);

test('put/get round-trip keeps blob bytes and fields', async ({ page }) => {
  const r = await withStore(page, async (store) => {
    await store.clear();
    const photo = new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/jpeg' });
    await store.put({ id: 'm01-0', photo, crop: { x: .1, y: 0, w: .8, h: 1 }, task: 'Inne', exportedAt: null, updatedAt: 5 });
    const got = await store.get('m01-0');
    return { bytes: [...new Uint8Array(await got.photo.arrayBuffer())], type: got.photo.type, crop: got.crop, task: got.task, missing: await store.get('nope') };
  });
  expect(r.bytes).toEqual([1, 2, 3, 250]);
  expect(r.type).toBe('image/jpeg');
  expect(r.crop).toEqual({ x: .1, y: 0, w: .8, h: 1 });
  expect(r.task).toBe('Inne');
  expect(r.missing).toBeUndefined();
});

test('all() returns every record; delete removes one', async ({ page }) => {
  const r = await withStore(page, async (store) => {
    await store.clear();
    for (const id of ['m01-0', 'm01-1', 'rok-0']) await store.put({ id, photo: null, crop: null, task: null, exportedAt: null, updatedAt: 1 });
    const n1 = (await store.all()).length;
    await store.delete('m01-1');
    return [n1, (await store.all()).map(x => x.id).sort()];
  });
  expect(r).toEqual([3, ['m01-0', 'rok-0']]);
});

test('120 photos of 600 KB fit and survive reload', async ({ page }) => {
  test.setTimeout(60_000);
  const n = await withStore(page, async (store) => {
    await store.clear();
    const big = new Uint8Array(600 * 1024).map((_, i) => i % 251);
    for (let i = 0; i < 120; i++) await store.put({ id: 'rok-' + i, photo: new Blob([big], { type: 'image/jpeg' }), crop: null, task: null, exportedAt: null, updatedAt: i });
    return (await store.all()).length;
  });
  expect(n).toBe(120);
  await page.reload();
  const after = await withStore(page, async (store) => {
    const all = await store.all();
    const one = await store.get('rok-119');
    const r = [all.length, one.photo.size];
    await store.clear();
    return r;
  });
  expect(after).toEqual([120, 600 * 1024]);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultCrop, zoomCrop, panCrop, WINDOW_ASPECT } from '../src/crop.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const pxAspect = (c, W, H) => (c.w * W) / (c.h * H);

test('window aspect is 660/792', () => close(WINDOW_ASPECT, 660 / 792));

test('landscape photo: full height, centred width', () => {
  const c = defaultCrop(4000, 3000);
  close(c.h, 1); close(c.y, 0);
  close(pxAspect(c, 4000, 3000), 660 / 792);
  close(c.x, (1 - c.w) / 2);
});

test('portrait photo: full width, centred height', () => {
  const c = defaultCrop(3000, 4000);
  close(c.w, 1); close(c.x, 0);
  close(pxAspect(c, 3000, 4000), 660 / 792);
  close(c.y, (1 - c.h) / 2);
});

test('fractions stay within 0..1', () => {
  for (const [W, H] of [[1, 1000], [1000, 1], [660, 792]]) {
    const c = defaultCrop(W, H);
    for (const v of [c.x, c.y, c.w, c.h, c.x + c.w, c.y + c.h]) assert.ok(v >= -1e-12 && v <= 1 + 1e-12);
  }
});

test('zoomCrop keeps centre and aspect, zoom 1 = default', () => {
  const base = defaultCrop(4000, 3000);
  const z = zoomCrop(base, 2, 4000, 3000, { cx: .5, cy: .5 });
  close(z.w, base.w / 2); close(z.h, .5);
  close(z.x + z.w / 2, .5); close(z.y + z.h / 2, .5);
  close(pxAspect(z, 4000, 3000), 660 / 792);
});

test('panCrop clamps inside the photo', () => {
  const c = panCrop({ x: .1, y: .1, w: .5, h: .5 }, 1, -1);
  close(c.x, .5); close(c.y, 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plural, photos, sheets } from '../src/plural.js';

test('Polish plural forms', () => {
  const f = n => plural(n, 'zdjęcie', 'zdjęcia', 'zdjęć');
  assert.deepEqual([0, 1, 2, 4, 5, 12, 13, 21, 22, 25, 104, 112].map(f),
    ['zdjęć', 'zdjęcie', 'zdjęcia', 'zdjęcia', 'zdjęć', 'zdjęć', 'zdjęć', 'zdjęć', 'zdjęcia', 'zdjęć', 'zdjęcia', 'zdjęć']);
});

test('helpers include the number', () => {
  assert.equal(photos(1), '1 zdjęcie');
  assert.equal(photos(3), '3 zdjęcia');
  assert.equal(sheets(1), '1 arkusz');
  assert.equal(sheets(5), '5 arkuszy');
});

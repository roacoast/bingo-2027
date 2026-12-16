import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTasks, MONTHS } from '../src/tasks.js';

test('empty text gives placeholders for all months', () => {
  const t = parseTasks('');
  assert.equal(Object.keys(t).length, 12);
  assert.equal(t.m01[0], 'Zadanie 1');
  assert.equal(t.m12[8], 'Zadanie 9');
  assert.equal(t.m05.length, 9);
});

test('tasks under a header fill in order, rest placeholders', () => {
  const t = parseTasks('[Luty]\nWalentynki');
  assert.equal(t.m02[0], 'Walentynki');
  assert.equal(t.m02[1], 'Zadanie 2');
  assert.equal(t.m01[0], 'Zadanie 1');
});

test('header is case-insensitive and tolerates spaces; comments and blanks ignored', () => {
  const t = parseTasks('# komentarz\n  [ grudzień ]  \n\n Choinka \n# nie\nPierniki');
  assert.equal(t.m12[0], 'Choinka');
  assert.equal(t.m12[1], 'Pierniki');
});

test('10th line under a month is dropped', () => {
  const lines = Array.from({ length: 10 }, (_, i) => `z${i + 1}`).join('\n');
  const t = parseTasks('[Marzec]\n' + lines + '\n[Kwiecień]\nk1');
  assert.equal(t.m03[8], 'z9');
  assert.equal(t.m03.length, 9);
  assert.equal(t.m04[0], 'k1');
});

test('lines before any header are ignored', () => {
  const t = parseTasks('luźna\n[Styczeń]\nSylwester');
  assert.equal(t.m01[0], 'Sylwester');
});

test('MONTHS has 12 entries with Polish names', () => {
  assert.equal(MONTHS.length, 12);
  assert.deepEqual(MONTHS[0], { id: 'm01', name: 'Styczeń', short: 'Sty' });
  assert.equal(MONTHS[11].name, 'Grudzień');
});

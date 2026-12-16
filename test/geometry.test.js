import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET, CARD, PHOTO, cardSlots, cutMarks, cardToSheet } from '../src/geometry.js';

test('sheet is 10x15 cm at 12 px/mm, card 63x88 mm', () => {
  assert.deepEqual(SHEET, { w: 1200, h: 1800 });
  assert.deepEqual(CARD, { w: 756, h: 1056 });
  assert.deepEqual(PHOTO, { x: 48, y: 48, w: 660, h: 792 });
});

test('two landscape slots with 72 px sides and 96 px vertical gaps', () => {
  const s = cardSlots();
  assert.deepEqual(s, [
    { x: 72, y: 96, w: 1056, h: 756, rotate: 90 },
    { x: 72, y: 948, w: 1056, h: 756, rotate: 90 },
  ]);
  assert.equal(72 + 1056 + 72, SHEET.w);
  assert.equal(96 + 756 + 96 + 756 + 96, SHEET.h);
});

test('cut marks: 8 per used slot, outside cards, inside sheet', () => {
  const slots = cardSlots();
  for (const n of [1, 2]) {
    const marks = cutMarks(n);
    assert.equal(marks.length, 8 * n);
    for (const m of marks) {
      for (const [x, y] of [[m.x1, m.y1], [m.x2, m.y2]]) {
        assert.ok(x >= 0 && x <= SHEET.w && y >= 0 && y <= SHEET.h, 'inside sheet');
        for (const s of slots) assert.ok(!(x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h), 'not on a card');
      }
    }
  }
});

test('one card: no marks near the empty second slot', () => {
  for (const m of cutMarks(1)) assert.ok(Math.max(m.y1, m.y2) <= 900, `mark reaches y=${Math.max(m.y1, m.y2)}`);
});

test('cardToSheet maps card corners into the slot (rotated 90 clockwise)', () => {
  const s = cardSlots()[0];
  assert.deepEqual(cardToSheet(s, 0, 0), { x: 1128, y: 96 });
  assert.deepEqual(cardToSheet(s, CARD.w, CARD.h), { x: 72, y: 852 });
});

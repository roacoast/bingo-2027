import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldRemind } from '../src/remind.js';

const DAY = 86400000, now = Date.UTC(2027, 5, 1);
const rec = (daysAgo, photo = true) => ({ photo: photo ? {} : null, updatedAt: now - daysAgo * DAY });

test('no photos → no reminder', () => {
  assert.equal(shouldRemind({ records: [rec(40, false)], lastBackup: null, snoozeUntil: null, now }), false);
});
test('never backed up, first photo 3 days old → not yet', () => {
  assert.equal(shouldRemind({ records: [rec(3)], lastBackup: null, snoozeUntil: null, now }), false);
});
test('never backed up, photo 8 days old → remind', () => {
  assert.equal(shouldRemind({ records: [rec(8), rec(1)], lastBackup: null, snoozeUntil: null, now }), true);
});
test('backup 40 days ago and photos added since → remind', () => {
  assert.equal(shouldRemind({ records: [rec(10)], lastBackup: now - 40 * DAY, snoozeUntil: null, now }), true);
});
test('backup 40 days ago but nothing new since → no reminder', () => {
  assert.equal(shouldRemind({ records: [rec(50)], lastBackup: now - 40 * DAY, snoozeUntil: null, now }), false);
});
test('backup 10 days ago → no reminder', () => {
  assert.equal(shouldRemind({ records: [rec(2)], lastBackup: now - 10 * DAY, snoozeUntil: null, now }), false);
});
test('snoozed → no reminder until snooze ends', () => {
  const base = { records: [rec(8)], lastBackup: null };
  assert.equal(shouldRemind({ ...base, snoozeUntil: now + DAY, now }), false);
  assert.equal(shouldRemind({ ...base, snoozeUntil: now - 1, now }), true);
});

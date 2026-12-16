import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onNewVersion } from '../src/update.js';

test('first install (no previous controller) never reloads', () => {
  assert.equal(onNewVersion({ hadController: false, msSinceLoad: 100 }), 'ignore');
});
test('update right after opening reloads at once', () => {
  assert.equal(onNewVersion({ hadController: true, msSinceLoad: 2000 }), 'reload');
});
test('update while in use waits for the next launch (never reload mid-use, e.g. camera open)', () => {
  assert.equal(onNewVersion({ hadController: true, msSinceLoad: 60_000 }), 'next-launch');
});

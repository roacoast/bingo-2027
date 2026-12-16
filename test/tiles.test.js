import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tileId, parseTileId } from '../src/tiles.js';

test('tileId formats tab and index', () => {
  assert.equal(tileId('m01', 0), 'm01-0');
  assert.equal(tileId('rok', 17), 'rok-17');
});

test('parseTileId round-trips', () => {
  assert.deepEqual(parseTileId('rok-17'), { tab: 'rok', index: 17 });
  assert.deepEqual(parseTileId(tileId('m12', 8)), { tab: 'm12', index: 8 });
});

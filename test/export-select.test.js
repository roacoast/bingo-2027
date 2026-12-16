import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectNew, selectMonth, sortRecords } from '../src/export-select.js';

const r = (id, photo = true, exportedAt = null) => ({ id, photo: photo ? {} : null, exportedAt });

test('selectNew skips empty and exported, orders by tab then index', () => {
  const recs = [r('rok-0'), r('m02-0'), r('m01-1'), r('m01-0'), r('m01-2', false), r('m01-3', true, 123), r('m01-10'), r('m01-9')];
  assert.deepEqual(selectNew(recs).map(x => x.id), ['m01-0', 'm01-1', 'm01-9', 'm01-10', 'm02-0', 'rok-0']);
});

test('selectMonth returns only that tab, filled, in pocket order (exported included)', () => {
  const recs = [r('m03-8'), r('m03-0', true, 5), r('m04-0'), r('m03-4', false), r('m03-2')];
  assert.deepEqual(selectMonth(recs, 'm03').map(x => x.id), ['m03-0', 'm03-2', 'm03-8']);
});

test('sortRecords puts months before rok', () => {
  assert.deepEqual(sortRecords([r('rok-1'), r('m12-0'), r('m01-5')]).map(x => x.id), ['m01-5', 'm12-0', 'rok-1']);
});

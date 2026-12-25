import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fanCards, fanLayout, nextTask, daysUntilStart, isLocked, showsPadlock, daysUntilOpen, parseRoute, routeHash, currentMonth } from '../src/home.js';
import { parseTasks } from '../src/tasks.js';

const rec = (id, addedAt, extra = {}) => ({ id, photo: { size: 1 }, addedAt, updatedAt: addedAt, ...extra });
const tiles = list => new Map(list.map(r => [r.id, r]));

test('fan: one card per month that has photos, Jan..Dec order, newest photo of each month', () => {
  const t = tiles([rec('m03-1', 5), rec('m01-0', 1), rec('m01-4', 9), rec('rok-0', 99), { id: 'm02-0', photo: null, task: 'x' }]);
  assert.deepEqual(fanCards(t).map(c => c.rec.id), ['m01-4', 'm03-1']);
  assert.deepEqual(fanCards(t).map(c => c.tab), ['m01', 'm03']);
});
test('fan: re-cropping an old photo does not make it the newest (addedAt beats updatedAt)', () => {
  const t = tiles([rec('m01-0', 1, { updatedAt: 500 }), rec('m01-1', 10)]);
  assert.equal(fanCards(t)[0].rec.id, 'm01-1');
});
test('fan: records from old versions without addedAt fall back to updatedAt', () => {
  const t = tiles([{ id: 'm05-0', photo: {}, updatedAt: 7 }, { id: 'm05-1', photo: {}, updatedAt: 3 }]);
  assert.equal(fanCards(t)[0].rec.id, 'm05-0');
});

test('fan layout stays inside the screen for 1..12 cards on the narrowest iPhone', () => {
  for (const width of [343, 358, 398]) for (let n = 1; n <= 12; n++) {
    const L = fanLayout(n, width);
    assert.equal(L.angles.length, n);
    // a rotated card is wider than an upright one: (w·cos + h·sin)/2 either side of its centre
    const extent = Math.max(...L.angles.map(a => { const r = Math.abs(a) * Math.PI / 180;
      return L.radius * Math.sin(r) + (L.cardW * Math.cos(r) + L.cardH * Math.sin(r)) / 2; })) + 6;
    assert.ok(extent <= width / 2, `n=${n} w=${width} extent ${extent}`);
    assert.ok(L.cardW >= 80, 'cards stay recognisable');
    assert.ok(L.height >= L.cardH && L.height < 420, 'box tall enough for the arc');
  }
});
test('fan layout: symmetric, single card upright, wider spread with more cards', () => {
  assert.deepEqual(fanLayout(1, 358).angles, [0]);
  const a3 = fanLayout(3, 358).angles, a12 = fanLayout(12, 358).angles;
  assert.equal(a3[0], -a3[2]);
  assert.ok(Math.abs(a12[0]) > Math.abs(a3[0]));
});

const tasks = parseTasks('[Marzec]\nA\nB\nC\nD\nE\nF\nG\nH\nI\n[Luty]\nL1\nL2');
test('next task: first empty tile of the current month, with its text', () => {
  const t = tiles([rec('m03-0', 1), rec('m03-1', 2)]);
  assert.deepEqual(nextTask({ tiles: t, tasks }, new Date('2027-03-10T12:00')), { id: 'm03-2', tab: 'm03', index: 2, label: 'C', earlier: false });
});
test('next task: own edited task text wins', () => {
  const t = tiles([{ id: 'm03-0', photo: null, task: 'Moje' }]);
  assert.equal(nextTask({ tiles: t, tasks }, new Date('2027-03-10T12:00')).label, 'Moje');
});
test('next task: month full → earliest earlier month with a gap; nothing left → null', () => {
  const full = m => Array.from({ length: 9 }, (_, i) => rec(`${m}-${i}`, i));
  const t = tiles([...full('m03'), ...full('m01')]);
  assert.deepEqual(nextTask({ tiles: t, tasks }, new Date('2027-03-10T12:00')), { id: 'm02-0', tab: 'm02', index: 0, label: 'L1', earlier: true });
  const all = tiles(['m01', 'm02', 'm03'].flatMap(full));
  assert.equal(nextTask({ tiles: all, tasks }, new Date('2027-03-10T12:00')), null);
});
test('next task: before 2027 it is January; after 2027 there is none', () => {
  assert.equal(nextTask({ tiles: new Map(), tasks }, new Date('2026-12-24T18:00')).tab, 'm01'); // styczeń dostępny od razu
  assert.equal(nextTask({ tiles: new Map(), tasks }, new Date('2028-01-02T10:00')), null);
});

test('countdown: Christmas Eve → 8 days, New Year → 0', () => {
  assert.equal(daysUntilStart(new Date('2026-12-24T18:00')), 8);
  assert.equal(daysUntilStart(new Date('2026-12-31T23:59')), 1);
  assert.equal(daysUntilStart(new Date('2027-01-01T00:01')), 0);
});

test('currentMonth: 2027 → its month, before → m01, after → m12', () => {
  assert.equal(currentMonth(new Date('2027-06-11T10:00')), 'm06');
  assert.equal(currentMonth(new Date('2026-12-24T10:00')), 'm01');
  assert.equal(currentMonth(new Date('2028-02-01T10:00')), 'm12');
});

test('locked: every month before 2027, future months in 2027, none after; no peeking', () => {
  const now = new Date('2027-03-10T12:00');
  assert.equal(isLocked('m03', now), false);
  assert.equal(isLocked('m02', now), false);
  assert.equal(isLocked('m04', now), true);
  assert.equal(isLocked('m01', new Date('2026-12-24T18:00')), false); // styczeń zawsze otwarty
  assert.equal(isLocked('m02', new Date('2027-01-31T23:59')), true);
  assert.equal(isLocked('m02', new Date('2027-02-01T00:00')), false);
  assert.equal(isLocked('m12', new Date('2028-01-05T12:00')), false);
  assert.equal(isLocked('rok', new Date('2026-12-24T18:00')), false);
});

test('padlock stays until tapped open; photos or 2028 skip it', () => {
  const now = new Date('2027-03-10T12:00');
  assert.equal(showsPadlock('m04', { now, opened: new Set(['m04']) }), true); // still locked
  assert.equal(showsPadlock('m03', { now }), true);
  assert.equal(showsPadlock('m03', { now, opened: new Set(['m03']) }), false);
  assert.equal(showsPadlock('m03', { now, filled: 1 }), false);
  assert.equal(showsPadlock('m05', { now: new Date('2028-01-05T12:00') }), false);
});

test('days until a month opens count calendar days', () => {
  assert.equal(daysUntilOpen('m01', new Date('2026-12-24T23:00')), 8);
  assert.equal(daysUntilOpen('m02', new Date('2027-01-31T08:00')), 1);
  assert.equal(daysUntilOpen('m04', new Date('2027-03-10T12:00')), 22);
  assert.equal(daysUntilOpen('m03', new Date('2027-03-10T12:00')), 0);
});

test('routes: hash ↔ view', () => {
  assert.deepEqual(parseRoute(''), { view: 'start' });
  assert.deepEqual(parseRoute('#/'), { view: 'start' });
  assert.deepEqual(parseRoute('#/kalendarz'), { view: 'cal' });
  assert.deepEqual(parseRoute('#/m07'), { view: 'month', tab: 'm07' });
  assert.deepEqual(parseRoute('#/rok'), { view: 'rok', tab: 'rok' });
  assert.deepEqual(parseRoute('#/m13'), { view: 'start' });
  assert.deepEqual(parseRoute('#/cokolwiek'), { view: 'start' });
  for (const h of ['#/', '#/kalendarz', '#/m07', '#/rok']) assert.equal(routeHash(parseRoute(h)), h);
});

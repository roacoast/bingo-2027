// Pure logic for the start screen, calendar and navigation (no DOM).
import { MONTHS, TILES_PER_MONTH } from './tasks.js';
import { parseTileId, tileId } from './tiles.js';

const added = r => r.addedAt ?? r.updatedAt ?? 0;

/** One card per month that has photos (Jan..Dec): the newest photo added in that month. */
export function fanCards(tiles) {
  const best = new Map();
  for (const r of tiles.values()) {
    if (!r.photo) continue;
    const { tab } = parseTileId(r.id);
    if (tab === 'rok') continue;
    const cur = best.get(tab);
    if (!cur || added(r) > added(cur)) best.set(tab, r);
  }
  return MONTHS.filter(m => best.has(m.id)).map(m => ({ tab: m.id, rec: best.get(m.id) }));
}

/** Card width, pivot radius and angles so the whole fan fits in `width` px. */
export function fanLayout(n, width) {
  if (n <= 1) return { cardW: Math.min(170, width * 0.5), radius: 0, angles: [0] };
  const cardW = Math.max(84, 170 - (n - 1) * 7);
  const max = Math.min(32, 6 + (n - 1) * 2.6);
  const fit = (width / 2 - cardW / 2 - 7) / Math.sin(max * Math.PI / 180);
  const radius = Math.min(fit, cardW * 3.2);
  return { cardW, radius, angles: Array.from({ length: n }, (_, i) => -max + (2 * max * i) / (n - 1)) };
}

/** Month id shown as "now": the 2027 month, January before 2027, December after. */
export function currentMonth(now = new Date()) {
  const y = now.getFullYear();
  return y < 2027 ? 'm01' : y > 2027 ? 'm12' : MONTHS[now.getMonth()].id;
}

const label = (state, tab, index) => state.tiles.get(tileId(tab, index))?.task ?? state.tasks[tab]?.[index] ?? '';
const firstGap = (state, tab) => {
  for (let i = 0; i < TILES_PER_MONTH; i++) if (!state.tiles.get(tileId(tab, i))?.photo) return i;
  return -1;
};

/** The task to suggest on the start screen: first gap this month, else the earliest gap in an earlier month. */
export function nextTask(state, now = new Date()) {
  if (now.getFullYear() > 2027) return null;
  const cur = currentMonth(now);
  const order = [cur, ...MONTHS.map(m => m.id).filter(id => id < cur)];
  for (const tab of order) {
    const index = firstGap(state, tab);
    if (index >= 0) return { id: tileId(tab, index), tab, index, label: label(state, tab, index), earlier: tab !== cur };
  }
  return null;
}

/** Whole days left until 1 January 2027 (0 once it has started). */
export function daysUntilStart(now = new Date()) {
  const ms = new Date(2027, 0, 1) - now;
  return ms > 0 ? Math.ceil(ms / 86400000) : 0;
}

/** Future months stay under a paper cover until she peeks or adds a photo. */
export function isCovered(tab, { now = new Date(), peeked = new Set(), filled = 0 }) {
  if (filled > 0 || peeked.has(tab)) return false;
  const y = now.getFullYear();
  if (y > 2027) return false;
  if (y < 2027) return tab !== 'm01';
  return tab > currentMonth(now);
}

export function parseRoute(hash = '') {
  const h = hash.replace(/^#\/?/, '');
  if (h === 'kalendarz') return { view: 'cal' };
  if (h === 'rok') return { view: 'rok', tab: 'rok' };
  if (MONTHS.some(m => m.id === h)) return { view: 'month', tab: h };
  return { view: 'start' };
}

export function routeHash(r) {
  return r.view === 'cal' ? '#/kalendarz' : r.view === 'rok' ? '#/rok' : r.view === 'month' ? `#/${r.tab}` : '#/';
}

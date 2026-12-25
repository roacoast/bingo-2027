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

export const cardHeight = w => (w - 12) * 792 / 660 + 6 + 28; // photo window + top border + caption

/** Card size, pivot radius (centre of card → pivot), angles and box height so the fan fits in `width` px. */
export function fanLayout(n, width) {
  const rad = d => d * Math.PI / 180;
  if (n <= 1) { const cardW = Math.min(150, width * 0.45), cardH = cardHeight(cardW); return { cardW, cardH, radius: 0, angles: [0], height: cardH + 16 }; }
  const cardW = Math.max(84, 146 - (n - 1) * 5.5), cardH = cardHeight(cardW);
  const max = Math.min(28, 6 + (n - 1) * 2.4), r = rad(max);
  const half = (cardW * Math.cos(r) + cardH * Math.sin(r)) / 2;
  const radius = Math.min((width / 2 - 7 - half) / Math.sin(r), cardW * 3.2);
  const height = cardH + radius * (1 - Math.cos(r)) + (cardW / 2) * Math.sin(r) + 16;
  return { cardW, cardH, radius, angles: Array.from({ length: n }, (_, i) => -max + (2 * max * i) / (n - 1)), height };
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
  if (now.getFullYear() > 2027) return null; // before 2027 only January (always open) is suggested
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

/** A month is locked until its first day of 2027: before 2027 every month, after 2027 none. No peeking. */
export function isLocked(tab, now = new Date()) {
  if (!MONTHS.some(m => m.id === tab) || tab === 'm01') return false; // styczeń zawsze otwarty
  const y = now.getFullYear();
  if (y < 2027) return true;
  if (y > 2027) return false;
  return tab > currentMonth(now);
}

/** The day a month unlocks. */
export const opensOn = tab => new Date(2027, Number(tab.slice(1)) - 1, 1);

/** Calendar days from today to the day the month unlocks (0 once it is open). */
export function daysUntilOpen(tab, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((opensOn(tab) - today) / 86400000));
}

/** The padlock stays drawn until she taps it open (or the month already has photos, e.g. after a restore). */
export const showsPadlock = (tab, { now = new Date(), opened = new Set(), filled = 0 } = {}) =>
  tab !== 'm01' && (isLocked(tab, now) || (now.getFullYear() <= 2027 && filled === 0 && !opened.has(tab)));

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

import { parseTasks, MONTHS, TILES_PER_MONTH } from './tasks.js';
import { parseTileId } from './tiles.js';
import { parseRoute, routeHash, currentMonth, isLocked, showsPadlock } from './home.js';
import { renderStart } from './ui/start.js';
import { renderCalendar, openMonth, opened } from './ui/calendar.js';
import { renderMonth } from './ui/month.js';
import { renderRok } from './ui/rok.js';
import { openStore, requestPersistence } from './store.js';
import { currentSheet, el } from './ui/sheet.js';
import { makeThumb, makeThumbs, MINI_SIDE } from './image.js';
import { shouldRemind } from './remind.js';
import { photos } from './plural.js';

const thumbs = new Map();
export const state = {
  tasks: parseTasks(''),
  tiles: new Map(),
  route: parseRoute(location.hash),
  tab: currentMonth(),
  fresh: null,
  pendingUnlock: null,
  rokPage: 0,
  rerender: () => render(),
  go(route) {
    const h = routeHash(route);
    if (location.hash === h || (h === '#/' && !location.hash)) { state.route = route; render(); }
    else location.hash = h;
  },
  openMonth: tab => openMonth(state, tab),
  pickPhoto: () => {},
  /** Object URL for a record's preview: 'thumb' (grid, 480 px), 'mini' (calendar, ~140 px) or 'fan'.
   *  The calendar and fan never fall back to the full photo (up to 108 of them would not fit in iPhone memory):
   *  they get null until ensureThumbs has made the preview. The 9-tile grid may use the photo meanwhile. */
  thumbUrl(rec, kind = 'thumb') {
    const src = kind === 'mini' ? rec.mini || rec.thumb : kind === 'fan' ? rec.thumb : rec.thumb || rec.photo;
    if (!src) return null;
    const key = rec.id + ':' + kind;
    const hit = thumbs.get(key);
    if (hit && hit.blob === src) return hit.url;
    if (hit) URL.revokeObjectURL(hit.url);
    const url = URL.createObjectURL(src);
    thumbs.set(key, { blob: src, url });
    return url;
  },
  filledIn(tab) {
    let n = 0;
    for (const r of this.tiles.values()) if (r.photo && parseTileId(r.id).tab === tab) n++;
    return n;
  },
  monthDone() {
    return new Set(MONTHS.map(m => m.id).filter(id => this.filledIn(id) >= TILES_PER_MONTH));
  },
};

const views = { start: renderStart, cal: renderCalendar, month: renderMonth, rok: renderRok };
export function registerView(name, fn) { views[name] = fn; }

const brand = () => el('h1', { class: 'brand' }, 'Bingo ', el('span', {}, '2027'));

function renderTop(route) {
  const left = document.querySelector('[data-top-left]'), right = document.querySelector('[data-top-right]');
  const total = MONTHS.reduce((n, m) => n + Math.min(state.filledIn(m.id), TILES_PER_MONTH), 0);
  if (route.view === 'start') {
    left.replaceChildren(brand());
    right.replaceChildren(el('span', { class: 'today' }, new Date().toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'long' })));
  } else if (route.view === 'cal') {
    left.replaceChildren(el('h1', { class: 'brand' }, 'Kalendarz'));
    right.replaceChildren(el('span', { class: 'count', 'data-counter': '' }, `${total} z ${MONTHS.length * TILES_PER_MONTH}`));
  } else if (route.view === 'month') {
    left.replaceChildren(el('button', { class: 'back', onclick: () => state.go({ view: 'cal' }) }, '‹ Kalendarz'));
    right.replaceChildren(el('span', { class: 'count', 'data-month-count': '' }, `${state.filledIn(route.tab)} z ${TILES_PER_MONTH}`));
  } else {
    left.replaceChildren(el('h1', { class: 'brand' }, 'Cały rok'));
    const n = [...state.tiles.values()].filter(r => r.photo && parseTileId(r.id).tab === 'rok').length;
    right.replaceChildren(el('span', { class: 'count' }, photos(n)));
  }
  for (const a of document.querySelectorAll('[data-nav]')) {
    const on = a.dataset.nav === route.view || (a.dataset.nav === 'cal' && route.view === 'month');
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

export function render() {
  let route = state.route;
  // A month behind a padlock never opens by link, arrow or back button: go to the calendar instead.
  if (route.view === 'month' && showsPadlock(route.tab, { opened: opened(), filled: state.filledIn(route.tab) })) {
    if (!isLocked(route.tab)) state.pendingUnlock = route.tab;
    route = state.route = { view: 'cal' };
    history.replaceState(null, '', routeHash(route));
  }
  state.tab = route.tab ?? currentMonth();
  document.body.dataset.view = route.view;
  renderTop(route);
  document.getElementById('notice').replaceChildren();
  views[route.view](document.getElementById('view'), state.tab, state);
  // On the start screen the backup reminder sits under the task, so the task's buttons stay in view.
  if (route.view === 'start') document.querySelector('.start')?.append(reminder() ?? '');
  state.fresh = null;
}

const DAY = 86400000;
function reminder() {
  const show = shouldRemind({ records: [...state.tiles.values()], lastBackup: Number(localStorage.getItem('lastBackup')) || null,
    snoozeUntil: Number(localStorage.getItem('remindSnooze')) || null, now: Date.now() });
  if (!show) return null;
  const last = Number(localStorage.getItem('lastBackup'));
  return el('div', { class: 'remind', role: 'status' },
    el('p', {}, last ? `Ostatnia kopia zapasowa: ${new Date(last).toLocaleDateString('pl-PL')}. Zrób nową, żeby nie stracić zdjęć.` : 'Zdjęcia są tylko w tym telefonie. Zrób kopię zapasową, żeby ich nie stracić.'),
    el('div', { class: 'row' },
      el('button', { class: 'btn', onclick: () => { localStorage.setItem('remindSnooze', String(Date.now() + 7 * DAY)); render(); } }, 'Później'),
      el('button', { class: 'btn primary', onclick: () => document.querySelector('[data-action=settings]').click() }, 'Zrób kopię')));
}

/** Make missing previews one by one (after a restore or for records from older versions). */
export async function ensureThumbs() {
  let changed = 0;
  for (const rec of [...state.tiles.values()]) {
    if (!rec.photo || (rec.thumb && rec.mini)) continue;
    try {
      const made = rec.thumb ? null : await makeThumbs(rec.photo); // one decode for both sizes
      const thumb = rec.thumb ?? made.thumb;
      const mini = rec.mini ?? made?.mini ?? await makeThumb(rec.thumb, MINI_SIDE);
      const cur = state.tiles.get(rec.id);
      if (cur?.photo !== rec.photo) continue;
      const next = { ...cur, thumb, mini };
      await app.store.put(next); state.tiles.set(rec.id, next); changed++;
      if (changed % 6 === 0 && !currentSheet()) render(); // show previews as they come, not only at the end
    } catch (e) { console.warn('thumb', rec.id, e); }
  }
  if (changed) render();
}

async function loadTasks() {
  try {
    const res = await fetch('zadania.txt', { cache: 'no-cache' });
    if (res.ok) state.tasks = parseTasks(await res.text());
  } catch { /* offline first run: placeholders */ }
}

export const app = {
  state, render, store: null, persisted: false,
  closeSheet() { currentSheet()?.close(); },
  ensureThumbs: () => ensureThumbs(),
};

export async function start(features = []) {
  app.store = await openStore();
  for (const rec of await app.store.all()) state.tiles.set(rec.id, rec);
  // Never wait long for zadania.txt: on a weak connection draw now and fill tasks in later.
  const tasks = loadTasks();
  const inTime = await Promise.race([tasks.then(() => true), new Promise(r => setTimeout(() => r(false), 1500))]);
  if (!inTime) tasks.then(() => render());
  for (const f of features) await f(app);
  addEventListener('hashchange', () => { const next = parseRoute(location.hash); if (next.view === 'rok' && state.route.view !== 'rok') state.rokPage = 0; state.route = next; currentSheet()?.close(); render(); scrollTo(0, 0); });
  // Back from the background on another day: today's month, date and next task may have changed.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !currentSheet()) render(); });
  render();
  document.body.dataset.ready = '1';
  app.afterStart?.();
  setTimeout(ensureThumbs, 300);
  app.persisted = await requestPersistence();
}

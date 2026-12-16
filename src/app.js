import { parseTasks, MONTHS, TILES_PER_MONTH } from './tasks.js';
import { parseTileId } from './tiles.js';
import { renderTabs } from './ui/tabs.js';
import { renderMonth } from './ui/month.js';
import { renderRok } from './ui/rok.js';
import { openStore, requestPersistence } from './store.js';
import { currentSheet, el } from './ui/sheet.js';
import { makeThumb } from './image.js';
import { shouldRemind } from './remind.js';

export function defaultTab(now = new Date()) {
  return now.getFullYear() === 2027 ? MONTHS[now.getMonth()].id : 'm01';
}

const thumbs = new Map();
export const state = {
  tasks: parseTasks(''),
  tiles: new Map(),
  tab: defaultTab(),
  fresh: null,
  rokPage: 0,
  rerender: () => render(),
  thumbUrl(rec) {
    const src = rec.thumb || rec.photo;
    const hit = thumbs.get(rec.id);
    if (hit && hit.blob === src) return hit.url;
    if (hit) URL.revokeObjectURL(hit.url);
    const url = URL.createObjectURL(src);
    thumbs.set(rec.id, { blob: src, url });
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

const views = { month: renderMonth, rok: renderRok };
export function registerView(name, fn) { views[name] = fn; }

export function render() {
  const total = MONTHS.reduce((n, m) => n + Math.min(state.filledIn(m.id), TILES_PER_MONTH), 0);
  document.querySelector('[data-counter]').textContent = `${total}/${MONTHS.length * TILES_PER_MONTH}`;
  renderTabs(document.querySelector('.tabs'), state.tab, { done: state.monthDone(), onSelect: tab => { if (tab === 'rok' && state.tab !== 'rok') state.rokPage = 0; state.tab = tab; render(); } });
  renderReminder();
  const view = document.getElementById('view');
  (state.tab === 'rok' && views.rok ? views.rok : views.month)(view, state.tab, state);
  state.fresh = null;
}

const DAY = 86400000;
function renderReminder() {
  const box = document.getElementById('notice');
  const show = shouldRemind({ records: [...state.tiles.values()], lastBackup: Number(localStorage.getItem('lastBackup')) || null,
    snoozeUntil: Number(localStorage.getItem('remindSnooze')) || null, now: Date.now() });
  if (!show) { box.replaceChildren(); return; }
  const last = Number(localStorage.getItem('lastBackup'));
  box.replaceChildren(el('div', { class: 'remind', role: 'status' },
    el('p', {}, last ? `Ostatnia kopia zapasowa: ${new Date(last).toLocaleDateString('pl-PL')}. Zrób nową, żeby nie stracić zdjęć.` : 'Zdjęcia są tylko w tym telefonie. Zrób kopię zapasową, żeby ich nie stracić.'),
    el('div', { class: 'row' },
      el('button', { class: 'btn', onclick: () => { localStorage.setItem('remindSnooze', String(Date.now() + 7 * DAY)); render(); } }, 'Później'),
      el('button', { class: 'btn primary', onclick: () => document.querySelector('[data-action=settings]').click() }, 'Zrób kopię'))));
}

/** Make missing grid thumbnails one by one (after a restore or for old records). */
export async function ensureThumbs() {
  for (const rec of [...state.tiles.values()]) {
    if (!rec.photo || rec.thumb) continue;
    try {
      const thumb = await makeThumb(rec.photo);
      const cur = state.tiles.get(rec.id);
      if (cur?.photo !== rec.photo) continue;
      const next = { ...cur, thumb };
      await app.store.put(next); state.tiles.set(rec.id, next);
    } catch (e) { console.warn('thumb', rec.id, e); }
  }
  render();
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
  // Never wait long for zadania.txt: on a weak connection draw the grid now and fill tasks in later.
  const tasks = loadTasks();
  const inTime = await Promise.race([tasks.then(() => true), new Promise(r => setTimeout(() => r(false), 1500))]);
  if (!inTime) tasks.then(() => render());
  for (const f of features) await f(app);
  render();
  document.body.dataset.ready = '1';
  app.afterStart?.();
  setTimeout(ensureThumbs, 300);
  app.persisted = await requestPersistence();
}

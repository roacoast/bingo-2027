import { parseTasks, MONTHS, TILES_PER_MONTH } from './tasks.js';
import { parseTileId } from './tiles.js';
import { renderTabs } from './ui/tabs.js';
import { renderMonth } from './ui/month.js';

export function defaultTab(now = new Date()) {
  return now.getFullYear() === 2027 ? MONTHS[now.getMonth()].id : 'm01';
}

const thumbs = new Map();
export const state = {
  tasks: parseTasks(''),
  tiles: new Map(),
  tab: defaultTab(),
  fresh: null,
  thumbUrl(rec) {
    const hit = thumbs.get(rec.id);
    if (hit && hit.blob === rec.photo) return hit.url;
    if (hit) URL.revokeObjectURL(hit.url);
    const url = URL.createObjectURL(rec.photo);
    thumbs.set(rec.id, { blob: rec.photo, url });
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

const views = { month: renderMonth };
export function registerView(name, fn) { views[name] = fn; }

export function render() {
  const total = MONTHS.reduce((n, m) => n + Math.min(state.filledIn(m.id), TILES_PER_MONTH), 0);
  document.querySelector('[data-counter]').textContent = `${total}/${MONTHS.length * TILES_PER_MONTH}`;
  renderTabs(document.querySelector('.tabs'), state.tab, { done: state.monthDone(), onSelect: tab => { state.tab = tab; render(); } });
  const view = document.getElementById('view');
  (state.tab === 'rok' && views.rok ? views.rok : views.month)(view, state.tab, state);
  state.fresh = null;
}

async function loadTasks() {
  try {
    const res = await fetch('zadania.txt', { cache: 'no-cache' });
    if (res.ok) state.tasks = parseTasks(await res.text());
  } catch { /* offline first run: placeholders */ }
}

async function start() {
  await loadTasks();
  for (const init of startHooks) await init(state);
  render();
  document.body.dataset.ready = '1';
}
const startHooks = [];
export function onStart(fn) { startHooks.push(fn); }

queueMicrotask(start);

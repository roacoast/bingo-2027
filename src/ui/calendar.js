import { MONTHS, TILES_PER_MONTH } from '../tasks.js';
import { tileId } from '../tiles.js';
import { isCovered, currentMonth } from '../home.js';
import { cropStyle } from '../crop.js';
import { el, openSheet } from './sheet.js';

export const peeked = () => { try { return new Set(JSON.parse(localStorage.getItem('peeked') || '[]')); } catch { return new Set(); } };

/** Open a month; a covered (future) month asks first, because its tasks are a surprise. */
export function openMonth(state, tab) {
  const now = new Date();
  if (!isCovered(tab, { now, peeked: peeked(), filled: state.filledIn(tab) })) return state.go({ view: 'month', tab });
  const name = MONTHS.find(m => m.id === tab).name;
  openSheet((panel, close) => panel.replaceChildren(
    el('p', { class: 'sheet-title' }, `Zajrzeć wcześniej do zadań na ${name.toLowerCase()}?`),
    el('p', { class: 'hint' }, 'Zadania na kolejne miesiące są niespodzianką.'),
    el('div', { class: 'row' },
      el('button', { class: 'btn', onclick: close }, 'Nie teraz'),
      el('button', { class: 'btn primary', onclick: () => {
        localStorage.setItem('peeked', JSON.stringify([...peeked(), tab]));
        close(); state.go({ view: 'month', tab });
      } }, 'Zajrzyj'))), { label: 'Zasłonięty miesiąc' });
}

export function renderCalendar(root, _tab, state) {
  const now = new Date();
  const cur = now.getFullYear() === 2027 ? currentMonth(now) : null;
  const done = state.monthDone();
  const seen = peeked();
  const cards = MONTHS.map(m => {
    const n = state.filledIn(m.id);
    const covered = isCovered(m.id, { now, peeked: seen, filled: n });
    const cells = Array.from({ length: TILES_PER_MONTH }, (_, i) => {
      const rec = state.tiles.get(tileId(m.id, i));
      const url = rec?.photo && state.thumbUrl(rec, 'mini');
      if (!url) return el('span', { class: 'mcell' + (rec?.photo ? ' on' : '') });
      const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
      img.src = url;
      if (rec.crop) img.style.cssText = cropStyle(rec.crop);
      return el('span', { class: 'mcell on' }, img);
    });
    return el('button', {
      class: 'mcard' + (m.id === cur ? ' now' : '') + (covered ? ' covered' : ''), 'data-cal': m.id,
      'aria-label': covered ? `${m.name}, zasłonięty` : `${m.name}, ${n} z ${TILES_PER_MONTH}`,
      onclick: () => openMonth(state, m.id),
    },
      el('span', { class: 'mhead' }, el('span', { class: 'mname' }, m.name), covered ? null : el('small', {}, `${n}/${TILES_PER_MONTH}`)),
      el('span', { class: 'mgrid' }, cells),
      done.has(m.id) ? el('span', { class: 'stamp' }, 'BINGO') : null,
      covered ? el('span', { class: 'cover', 'aria-hidden': 'true' }, 'uchyl') : null);
  });
  root.replaceChildren(el('div', { class: 'cal' }, cards));
}

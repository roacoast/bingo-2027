import { MONTHS, TILES_PER_MONTH } from '../tasks.js';
import { tileId } from '../tiles.js';
import { isLocked, showsPadlock, daysUntilOpen, opensOn, currentMonth } from '../home.js';
import { cropStyle } from '../crop.js';
import { el, openSheet } from './sheet.js';

export const opened = () => { try { return new Set(JSON.parse(localStorage.getItem('opened') || '[]')); } catch { return new Set(); } };
const markOpened = tab => localStorage.setItem('opened', JSON.stringify([...new Set([...opened(), tab])]));

const monthName = tab => MONTHS.find(m => m.id === tab).name;
const dateLabel = tab => opensOn(tab).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
const daysLabel = n => n === 1 ? 'jutro' : `za ${n} dni`;
const shortDate = tab => `od 1.${tab.slice(1)}`;

const NS = 'http://www.w3.org/2000/svg';
export function padlockSvg() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 48'); svg.setAttribute('class', 'padlock'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<path class="shackle" d="M11 22v-8a9 9 0 0 1 18 0v8" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>'
    + '<rect class="body" x="4" y="21" width="32" height="25" rx="6" fill="currentColor"/>'
    + '<circle cx="20" cy="31" r="3.4" fill="var(--paper)"/><rect x="18.4" y="32" width="3.2" height="7" rx="1.6" fill="var(--paper)"/>';
  return svg;
}

/** A month that is still locked: say when it opens. */
function lockedSheet(tab) {
  const n = daysUntilOpen(tab);
  openSheet((panel, close) => panel.replaceChildren(
    el('div', { class: 'lock-sheet' }, padlockSvg()),
    el('p', { class: 'sheet-title' }, `${monthName(tab)} otworzy się ${dateLabel(tab)}`),
    el('p', { class: 'hint' }, `Jeszcze ${n === 1 ? '1 dzień' : `${n} dni`}. Zadania są niespodzianką.`),
    el('div', { class: 'row' }, el('button', { class: 'btn primary', onclick: close }, 'Czekam'))), { label: 'Zamknięty miesiąc' });
}

/** Open a month from anywhere. Locked → say when; padlock not opened yet → go to the calendar and open it there. */
export function openMonth(state, tab) {
  const now = new Date();
  if (isLocked(tab, now)) return lockedSheet(tab);
  if (showsPadlock(tab, { now, opened: opened(), filled: state.filledIn(tab) })) { state.pendingUnlock = tab; return state.go({ view: 'cal' }); }
  state.go({ view: 'month', tab });
}

/** Tap on a padlock: shake while the month is locked, open it (and then the month) once its day has come. */
function tapLock(state, card, tab) {
  if (card.classList.contains('opening')) return;
  const now = new Date();
  const label = card.querySelector('.lock-label');
  if (isLocked(tab, now)) {
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    label.textContent = daysLabel(daysUntilOpen(tab, now));
    clearTimeout(card._t); card._t = setTimeout(() => { label.textContent = shortDate(tab); card.classList.remove('shake'); }, 2200);
    return;
  }
  markOpened(tab);
  card.classList.add('opening');
  label.textContent = 'otwarte!';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => state.go({ view: 'month', tab }), reduce ? 0 : 1100);
}

export function renderCalendar(root, _tab, state) {
  const now = new Date();
  const cur = now.getFullYear() === 2027 ? currentMonth(now) : null;
  const done = state.monthDone();
  const seen = opened();
  const cards = MONTHS.map(m => {
    const n = state.filledIn(m.id);
    const lockedNow = isLocked(m.id, now);
    const padlock = showsPadlock(m.id, { now, opened: seen, filled: n });
    const cells = Array.from({ length: TILES_PER_MONTH }, (_, i) => {
      const rec = state.tiles.get(tileId(m.id, i));
      const url = rec?.photo && state.thumbUrl(rec, 'mini');
      if (!url) return el('span', { class: 'mcell' + (rec?.photo ? ' on' : '') });
      const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
      img.src = url;
      if (rec.crop) img.style.cssText = cropStyle(rec.crop);
      return el('span', { class: 'mcell on' }, img);
    });
    const card = el('button', {
      class: 'mcard' + (m.id === cur ? ' now' : '') + (padlock ? ' locked' : '') + (padlock && !lockedNow ? ' ready' : ''), 'data-cal': m.id,
      'aria-label': lockedNow ? `${m.name}, zamknięty do ${dateLabel(m.id)}` : padlock ? `${m.name}, otwórz kłódkę` : `${m.name}, ${n} z ${TILES_PER_MONTH}`,
    },
      el('span', { class: 'mhead' }, el('span', { class: 'mname' }, m.name), padlock ? null : el('small', {}, `${n}/${TILES_PER_MONTH}`)),
      el('span', { class: 'mgrid' }, cells),
      done.has(m.id) ? el('span', { class: 'stamp' }, 'BINGO') : null,
      padlock ? el('span', { class: 'lock', 'aria-hidden': 'true' }, padlockSvg(), el('span', { class: 'lock-label' }, lockedNow ? shortDate(m.id) : 'otwórz')) : null);
    card.addEventListener('click', () => padlock ? tapLock(state, card, m.id) : state.go({ view: 'month', tab: m.id }));
    return card;
  });
  root.replaceChildren(el('div', { class: 'cal' }, cards));
  // Came here to open a padlock (arrow, link or the start screen): play it on its card.
  const pending = state.pendingUnlock; state.pendingUnlock = null;
  const card = pending && root.querySelector(`[data-cal=${pending}].locked`);
  if (card) { card.scrollIntoView({ block: 'center' }); setTimeout(() => tapLock(state, card, pending), 450); }
}

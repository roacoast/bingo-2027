import { MONTHS } from '../tasks.js';
import { fanCards, fanLayout, nextTask, daysUntilStart, currentMonth, showsPadlock } from '../home.js';
import { opened, padlockSvg } from './calendar.js';
import { cropStyle } from '../crop.js';
import { el } from './sheet.js';
import { rokItems } from './rok.js';
import { tileId } from '../tiles.js';
import { photos } from '../plural.js';

const monthName = tab => MONTHS.find(m => m.id === tab).name.toLowerCase();

function fan(root, state, now) {
  const cards = fanCards(state.tiles);
  const width = Math.min(root.clientWidth || 358, 460);
  const box = el('button', { class: 'fan', 'data-fan': '', onclick: () => state.go({ view: 'cal' }),
    'aria-label': cards.length ? `Kalendarz. Zdjęcia z ${cards.length} mies.` : 'Kalendarz' });
  if (!cards.length) {
    const days = daysUntilStart(now);
    box.classList.add('fan-empty');
    const L = fanLayout(3, width);
    box.style.height = L.height + 'px';
    L.angles.forEach(a => box.append(el('div', { class: 'fcard blank', style: `width:${L.cardW}px;margin-left:${-L.cardW / 2}px;transform-origin:50% ${L.cardH / 2 + L.radius}px;transform:rotate(${a}deg)` },
      el('div', { class: 'fph' }), el('span', { class: 'fcap' }, ' '))));
    box.append(el('div', { class: 'fan-note' }, days > 0
      ? [el('b', { 'data-countdown': '' }, days === 1 ? '1 dzień' : `${days} dni`), el('span', {}, 'do startu bingo')]
      : [el('span', {}, 'Tu pojawi się po jednym zdjęciu z każdego miesiąca')]));
    return box;
  }
  const L = fanLayout(cards.length, width);
  box.style.height = L.height + 'px';
  cards.forEach(({ tab, rec }, i) => {
    const url = state.thumbUrl(rec, 'fan');
    const img = url ? el('img', { alt: '', loading: 'lazy', decoding: 'async' }) : null;
    if (img) { img.src = url; if (rec.crop) img.style.cssText = cropStyle(rec.crop); }
    box.append(el('div', { class: 'fcard', 'data-fan-card': tab,
      style: `width:${L.cardW}px;margin-left:${-L.cardW / 2}px;transform-origin:50% ${L.cardH / 2 + L.radius}px;transform:rotate(${L.angles[i].toFixed(2)}deg)` },
      el('div', { class: 'fph' }, img), el('span', { class: 'fcap' }, monthName(tab))));
  });
  return box;
}

function taskCard(state, now) {
  if (now.getFullYear() < 2027) return el('section', { class: 'task-card', 'data-next': 'locked' },
    el('p', { class: 'kicker' }, 'Pierwsze zadania'),
    el('p', { class: 'task-text' }, 'Styczeń otworzy się 1 stycznia'),
    el('div', { class: 'row' }, el('button', { class: 'btn primary', onclick: () => state.go({ view: 'cal' }) }, 'Zobacz kłódki')));
  const cur = currentMonth(now);
  if (now.getFullYear() === 2027 && showsPadlock(cur, { now, opened: opened(), filled: state.filledIn(cur) })) {
    return el('section', { class: 'task-card new-month', 'data-next': 'unlock' },
      el('p', { class: 'kicker' }, 'Nowy miesiąc'),
      el('p', { class: 'task-text' }, `${MONTHS.find(m => m.id === cur).name} już czeka`),
      el('div', { class: 'row' }, el('button', { class: 'btn primary', onclick: () => state.openMonth(cur) }, padlockSvg(), 'Otwórz kłódkę')));
  }
  const t = nextTask(state, now);
  const pick = (kind, id) => () => state.pickPhoto(kind, id);
  const buttons = id => el('div', { class: 'row' },
    el('button', { class: 'btn primary', onclick: pick('camera', id) }, 'Zrób zdjęcie'),
    el('button', { class: 'btn', onclick: pick('gallery', id) }, 'Dodaj zdjęcie'));
  if (t) {
    const kicker = t.earlier ? `Jeszcze z miesiąca: ${monthName(t.tab)}` : `Najbliższe zadanie · ${monthName(t.tab)}, ${t.index + 1} z 9`;
    return el('section', { class: 'task-card', 'data-next': t.id },
      el('p', { class: 'kicker' }, kicker),
      el('p', { class: 'task-text' }, t.label || `Zadanie ${t.index + 1}`),
      buttons(t.id));
  }
  if (now.getFullYear() > 2027) {
    const n = [...state.tiles.values()].filter(r => r.photo).length;
    return el('section', { class: 'task-card' }, el('p', { class: 'task-text' }, 'Bingo 2027 zakończone'), el('p', { class: 'kicker' }, `W albumie: ${photos(n)}.`));
  }
  const items = rokItems(state);
  return el('section', { class: 'task-card', 'data-next': 'rok' },
    el('p', { class: 'kicker' }, 'Wszystkie zadania do tej pory zrobione'),
    el('p', { class: 'task-text' }, 'Coś jeszcze? Dodaj do Całego roku'),
    buttons(tileId('rok', items[items.length - 1])));
}

export function renderStart(root, _tab, state) {
  const now = new Date();
  root.replaceChildren(el('div', { class: 'start' }, fan(root, state, now), taskCard(state, now)));
}

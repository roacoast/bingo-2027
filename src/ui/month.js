import { MONTHS, TILES_PER_MONTH } from '../tasks.js';
import { tileId } from '../tiles.js';
import { cropStyle } from '../crop.js';

const tilt = i => [-1.2, .8, -.4, 1, -.9, .5, -.6, 1.1, -.3][i % 9] + 'deg';

export function tileLabel(state, id, tab, index) {
  const rec = state.tiles.get(id);
  if (rec?.task) return rec.task;
  return tab === 'rok' ? '' : state.tasks[tab][index];
}

function tileEl(state, tab, index) {
  const id = tileId(tab, index);
  const rec = state.tiles.get(id);
  const label = tileLabel(state, id, tab, index);
  const b = document.createElement('button');
  b.className = 'tile' + (rec?.photo ? '' : ' empty') + (state.fresh === id ? ' fresh' : '');
  b.style.setProperty('--tilt', tilt(index));
  b.dataset.id = id;
  const ph = document.createElement('div'); ph.className = 'ph';
  if (rec?.photo) {
    const img = document.createElement('img'); img.alt = label; img.loading = 'lazy'; img.src = state.thumbUrl(rec);
    if (rec.crop) img.style.cssText = cropStyle(rec.crop);
    ph.append(img);
    if (rec.exportedAt) { const s = document.createElement('span'); s.className = 'badge'; s.textContent = '✓ wydrukowane'; ph.append(s); }
    b.setAttribute('aria-label', (label || 'Zdjęcie') + ', zdjęcie dodane');
  } else {
    const t = document.createElement('span'); t.className = 'task'; t.textContent = label || 'Dodaj zdjęcie';
    const p = document.createElement('span'); p.className = 'plus'; p.textContent = '+'; p.ariaHidden = 'true';
    ph.append(t, p);
    b.setAttribute('aria-label', (label || 'Puste miejsce') + ', dodaj zdjęcie');
  }
  const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = label || ' ';
  b.append(ph, cap);
  b.addEventListener('click', () => document.dispatchEvent(new CustomEvent('tile-open', { detail: { id } })));
  return b;
}

export function renderMonth(root, tab, state) {
  const m = MONTHS.find(x => x.id === tab);
  const count = state.filledIn(tab);
  const head = document.createElement('div'); head.className = 'month-head';
  head.innerHTML = `<h2 data-month-title></h2><p><b>${count}</b> z ${TILES_PER_MONTH}</p>`;
  head.querySelector('h2').textContent = m.name;
  const grid = document.createElement('div'); grid.className = 'grid';
  for (let i = 0; i < TILES_PER_MONTH; i++) grid.append(tileEl(state, tab, i));
  root.replaceChildren(head, grid);
}

export { tileEl };

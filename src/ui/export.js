import { el, openSheet } from './sheet.js';
import { selectNew, selectMonth, sortRecords } from '../export-select.js';
import { renderSheets } from '../print.js';
import { parseTileId } from '../tiles.js';
import { MONTHS } from '../tasks.js';
import { tileLabel } from './month.js';
import { cropStyle } from '../crop.js';

const sheetsWord = n => (n === 1 ? 'arkusz' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'arkusze' : 'arkuszy');
const photosWord = n => (n === 1 ? 'zdjęcie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'zdjęcia' : 'zdjęć');

export function initExport(app) {
  const { state, store, render } = app;

  function cardFor(rec) {
    const { tab, index } = parseTileId(rec.id);
    const m = MONTHS.find(x => x.id === tab);
    return { tab, photo: rec.photo, crop: rec.crop, label: tileLabel(state, rec.id, tab, index), sub: m ? `${m.name.toLocaleLowerCase('pl')} 2027` : '2027' };
  }

  function menu(panel) {
    const all = [...state.tiles.values()];
    const fresh = selectNew(all);
    const monthTab = state.tab !== 'rok' ? state.tab : null;
    const month = monthTab ? selectMonth(all, monthTab) : [];
    const mName = monthTab && MONTHS.find(m => m.id === monthTab).name;
    panel.replaceChildren(
      el('p', { class: 'sheet-title' }, 'Eksport do druku'),
      el('p', { class: 'hint' }, 'Zdjęcia wyjdą jako arkusze 10×15 cm, po 2 karty 6,3×8,8 cm na arkusz.'),
      el('div', { class: 'actions' },
        fresh.length
          ? el('button', { class: 'btn primary', onclick: () => prepare(panel, fresh) }, `Eksportuj nowe (${fresh.length} ${photosWord(fresh.length)})`)
          : el('p', { class: 'empty-note' }, 'Nic nowego do eksportu. Wszystkie zdjęcia są już wyeksportowane.'),
        month.length ? el('button', { class: 'btn', onclick: () => prepare(panel, month) }, `Cały miesiąc: ${mName} (${month.length})`) : null,
        all.some(r => r.photo) ? el('button', { class: 'btn', onclick: () => pickView(panel) }, 'Zaznacz ręcznie') : null));
  }

  function pickView(panel) {
    const chosen = new Set();
    const recs = sortRecords([...state.tiles.values()].filter(r => r.photo));
    const go = el('button', { class: 'btn primary', disabled: true, onclick: () => prepare(panel, recs.filter(r => chosen.has(r.id))) }, 'Eksportuj zaznaczone (0)');
    const groups = new Map();
    for (const r of recs) {
      const { tab, index } = parseTileId(r.id);
      if (!groups.has(tab)) groups.set(tab, []);
      const label = tileLabel(state, r.id, tab, index) || 'Zdjęcie ' + (index + 1);
      const img = el('img', { alt: '' }); img.src = state.thumbUrl(r); img.style.cssText = 'position:absolute;' + cropStyle(r.crop);
      const box = el('input', { type: 'checkbox', 'aria-label': label, onchange: e => {
        e.target.checked ? chosen.add(r.id) : chosen.delete(r.id);
        go.textContent = `Eksportuj zaznaczone (${chosen.size})`; go.disabled = !chosen.size;
      } });
      groups.get(tab).push(el('label', { class: 'pick' + (r.exportedAt ? ' done' : '') }, box, el('span', { class: 'pick-ph' }, img), el('span', { class: 'pick-cap' }, label)));
    }
    panel.replaceChildren(
      el('p', { class: 'sheet-title' }, 'Zaznacz zdjęcia'),
      el('p', { class: 'hint' }, 'Wyszarzone są już wyeksportowane, ale można je wybrać jeszcze raz.'),
      ...[...groups].map(([tab, items]) => el('section', { class: 'pick-group' },
        el('h3', {}, tab === 'rok' ? 'Cały rok' : MONTHS.find(m => m.id === tab).name), el('div', { class: 'pick-grid' }, items))),
      el('div', { class: 'row sticky' }, el('button', { class: 'btn', onclick: () => menu(panel) }, 'Wróć'), go));
  }

  async function prepare(panel, recs) {
    panel.replaceChildren(el('p', { class: 'sheet-title busy' }, 'Przygotowuję arkusze…'));
    let files;
    try { files = await renderSheets(recs.map(cardFor)); }
    catch (e) { console.error(e); panel.replaceChildren(el('p', { class: 'sheet-title' }, 'Coś poszło nie tak.'), el('button', { class: 'btn', onclick: () => menu(panel) }, 'Wróć')); return; }
    ready(panel, recs, files);
  }

  function ready(panel, recs, files, note) {
    const n = files.length;
    const canShare = navigator.canShare?.({ files }) && navigator.share;
    const mark = async () => {
      const now = Date.now();
      const updated = recs.map(r => ({ ...state.tiles.get(r.id), exportedAt: now }));
      await store.putMany(updated);
      for (const u of updated) state.tiles.set(u.id, u);
      render();
      done(panel, n);
    };
    const parts = [
      el('p', { class: 'sheet-title' }, `Do zapisu: ${n} ${sheetsWord(n)}`),
      el('p', { class: 'hint' }, `${recs.length} ${photosWord(recs.length)}. Na następnym ekranie wybierz „Zapisz obrazy”, żeby trafiły do Zdjęć.`),
      note ? el('p', { class: 'warn' }, note) : null,
    ];
    if (canShare) {
      parts.push(el('div', { class: 'actions' },
        el('button', { class: 'btn primary', onclick: async () => {
          try { await navigator.share({ files }); await mark(); }
          catch (e) { if (e.name !== 'AbortError') console.error(e); ready(panel, recs, files, e.name === 'AbortError' ? 'Anulowano. Nic nie zostało oznaczone.' : 'Nie udało się zapisać. Spróbuj jeszcze raz.'); }
        } }, `Zapisz ${n} ${sheetsWord(n)}`),
        el('button', { class: 'btn ghost', onclick: () => menu(panel) }, 'Wróć')));
    } else {
      parts.push(el('div', { class: 'downloads' }, files.map(f => {
        const a = el('a', { class: 'btn', download: f.name }, 'Pobierz ' + f.name); a.href = URL.createObjectURL(f); return a;
      })), el('div', { class: 'actions' }, el('button', { class: 'btn primary', onclick: mark }, 'Oznacz jako wyeksportowane'), el('button', { class: 'btn ghost', onclick: () => menu(panel) }, 'Wróć')));
    }
    panel.replaceChildren(...parts);
  }

  function done(panel, n) {
    panel.replaceChildren(
      el('p', { class: 'sheet-title' }, 'Gotowe'),
      el('ol', { class: 'steps' },
        el('li', {}, `Arkusze są w Zdjęciach (${n}).`),
        el('li', {}, 'W apce Rossmann albo w fotokiosku wybierz odbitki 10×15, błyszczące lub matowe.'),
        el('li', {}, 'Wyłącz „dopasuj/przytnij” i automatyczną korektę, jeśli są takie opcje.'),
        el('li', {}, 'Po wydrukowaniu wytnij karty po szarych znacznikach i włóż do segregatora.')),
      el('button', { class: 'btn', onclick: () => app.closeSheet() }, 'Zamknij'));
  }

  document.querySelector('[data-action=export]').addEventListener('click', () => openSheet(menu, { label: 'Eksport' }));
}

import { tileEl } from './month.js';
import { parseTileId } from '../tiles.js';
import { el } from './sheet.js';
import { photos } from '../plural.js';

const PAGE = 9;

/** Filled "rok" tiles in index order, plus one empty tile after the last. */
export function rokItems(state) {
  const filled = [...state.tiles.values()].filter(r => r.photo && parseTileId(r.id).tab === 'rok').map(r => parseTileId(r.id).index).sort((a, b) => a - b);
  const next = filled.length ? filled[filled.length - 1] + 1 : 0;
  return [...filled, next];
}

export function renderRok(root, _tab, state) {
  const items = rokItems(state);
  const pages = Math.ceil(items.length / PAGE);
  state.rokPage = Math.min(state.rokPage ?? 0, pages - 1);
  const page = state.rokPage;
  const head = el('div', { class: 'month-head' }, el('h2', { 'data-month-title': '' }, 'Cały rok'), el('p', {}, photos(items.length - 1)));
  const grid = el('div', { class: 'grid' }, items.slice(page * PAGE, page * PAGE + PAGE).map(i => tileEl(state, 'rok', i)));
  const go = d => { state.rokPage = page + d; state.rerender(); };
  const pager = pages > 1 ? el('div', { class: 'pager' },
    el('button', { class: 'btn icon', 'aria-label': 'Poprzednia strona', disabled: page === 0, onclick: () => go(-1) }, '‹'),
    el('span', { 'data-pager': '' }, `${page + 1}/${pages}`),
    el('button', { class: 'btn icon', 'aria-label': 'Następna strona', disabled: page === pages - 1, onclick: () => go(1) }, '›')) : null;
  root.replaceChildren(head, grid, ...(pager ? [pager] : []));
}

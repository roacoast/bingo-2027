import { MONTHS } from '../tasks.js';

export const TABS = [...MONTHS.map(m => ({ id: m.id, label: m.short, name: m.name })), { id: 'rok', label: 'Rok', name: 'Cały rok' }];

export function renderTabs(root, current, { done = new Set(), onSelect }) {
  root.replaceChildren(...TABS.map(t => {
    const b = document.createElement('button');
    b.className = 'tab'; b.role = 'tab'; b.id = 'tab-' + t.id;
    b.setAttribute('aria-selected', String(t.id === current));
    b.textContent = t.label;
    if (done.has(t.id)) { const d = document.createElement('span'); d.className = 'dot'; d.title = 'Bingo!'; b.append(d); }
    b.addEventListener('click', () => onSelect(t.id));
    return b;
  }));
  root.querySelector('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// Bottom sheet dialog. build(panel, close) fills the panel; returns { close, panel }.
let open = null;

export function openSheet(build, { label = 'Okno' } = {}) {
  open?.close();
  const layer = document.getElementById('layer');
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const panel = document.createElement('div');
  panel.className = 'sheet'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', label);
  const prevFocus = document.activeElement;
  const onKey = e => { if (e.key === 'Escape') close(); };
  function close() {
    if (open?.panel !== panel) return;
    open = null;
    document.removeEventListener('keydown', onKey);
    scrim.remove(); panel.remove();
    prevFocus?.focus?.({ preventScroll: true });
  }
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  layer.append(scrim, panel);
  open = { close, panel };
  // Children passed as null/false are skipped (replaceChildren would print "null").
  const replace = panel.replaceChildren.bind(panel);
  panel.replaceChildren = (...kids) => replace(...kids.flat().filter(k => k != null && k !== false));
  panel.tabIndex = -1;
  build(panel, close);
  panel.focus({ preventScroll: true });
  return open;
}

export const currentSheet = () => open;

export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}

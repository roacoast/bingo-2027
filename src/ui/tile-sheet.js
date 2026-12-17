import { el, openSheet, currentSheet } from './sheet.js';
import { buildCropper } from './cropper.js';
import { normalizePhoto } from '../image.js';
import { defaultCrop, cropStyle } from '../crop.js';
import { parseTileId } from '../tiles.js';
import { MONTHS, TILES_PER_MONTH } from '../tasks.js';
import { tileLabel } from './month.js';

export function initTileSheet(app) {
  const { state, store, render } = app;
  const camera = document.querySelector('input[data-pick=camera]');
  const gallery = document.querySelector('input[data-pick=gallery]');
  let pendingId = null;

  const pick = (input, id) => { pendingId = id; input.value = ''; input.click(); };
  // Start screen buttons open the camera / gallery straight away (must run inside the tap).
  state.pickPhoto = (kind, id) => pick(kind === 'camera' ? camera : gallery, id);

  async function onFile(e) {
    const file = e.target.files?.[0];
    const id = pendingId; pendingId = null;
    if (!file || !id) return;
    const busy = el('p', { class: 'sheet-title busy' }, 'Wywołuję zdjęcie…');
    // Picked from the start screen there is no sheet yet: open one so she sees it working.
    if (!document.querySelector('.sheet')) openSheet(p => p.replaceChildren(busy), { label: 'Zdjęcie' });
    const sheet = document.querySelector('.sheet');
    sheet.replaceChildren(busy);
    const mine = currentSheet(); // close only this sheet later, never one she opened meanwhile
    try {
      const { blob, thumb, mini, width, height } = await normalizePhoto(file);
      const { tab } = parseTileId(id);
      const before = state.filledIn(tab);
      const old = state.tiles.get(id);
      const now = Date.now();
      const rec = { id, photo: blob, thumb, mini, crop: defaultCrop(width, height), task: old?.task ?? null, exportedAt: null, updatedAt: now, addedAt: now };
      await store.put(rec);
      state.tiles.set(id, rec);
      state.fresh = id;
      if (currentSheet() === mine) app.closeSheet();
      app.afterChange?.(id);
      render();
      if (tab !== 'rok' && before === TILES_PER_MONTH - 1 && state.filledIn(tab) === TILES_PER_MONTH) showBingo(tab);
    } catch (err) {
      console.error(err);
      const msg = (p, close) => p.replaceChildren(el('p', { class: 'sheet-title' }, 'Nie udało się wczytać zdjęcia.'),
        el('p', { class: 'hint' }, 'Spróbuj inne zdjęcie albo zrób nowe.'),
        el('button', { class: 'btn', onclick: () => app.closeSheet() }, 'Zamknij'));
      const open = document.querySelector('.sheet');
      if (open) msg(open); else openSheet(msg, { label: 'Zdjęcie' });
    }
  }
  camera.addEventListener('change', onFile);
  gallery.addEventListener('change', onFile);

  function header(id) {
    const { tab, index } = parseTileId(id);
    const where = tab === 'rok' ? 'Cały rok' : `${MONTHS.find(m => m.id === tab).name} · ${index + 1} z 9`;
    return [el('p', { class: 'sheet-kicker' }, where), el('p', { class: 'sheet-title hand' }, tileLabel(state, id, tab, index) || 'Wolne miejsce')];
  }

  function mainView(panel, id) {
    const rec = state.tiles.get(id);
    const { tab } = parseTileId(id);
    const parts = [...header(id)];
    if (rec?.photo) {
      const img = el('img', { alt: '' });
      img.src = state.thumbUrl(rec);
      img.style.cssText = 'position:absolute;' + cropStyle(rec.crop);
      parts.push(el('div', { class: 'preview' }, img));
      if (rec.exportedAt) parts.push(el('p', { class: 'printed' }, '✓ Wyeksportowane do druku ',
        el('button', { class: 'link', onclick: async () => { await save({ ...rec, exportedAt: null }); mainView(panel, id); } }, 'Oznacz jako niewydrukowane')));
      parts.push(el('div', { class: 'actions' },
        el('button', { class: 'btn', onclick: () => cropView(panel, id) }, 'Kadruj'),
        el('button', { class: 'btn', onclick: () => changeView(panel, id) }, 'Zmień zdjęcie'),
        el('button', { class: 'btn', onclick: () => editView(panel, id) }, 'Edytuj zadanie'),
        el('button', { class: 'btn danger', onclick: () => deleteView(panel, id) }, 'Usuń zdjęcie')));
    } else {
      parts.push(el('div', { class: 'actions' },
        el('button', { class: 'btn primary', onclick: () => pick(camera, id) }, 'Zrób zdjęcie'),
        el('button', { class: 'btn', onclick: () => pick(gallery, id) }, 'Wybierz z galerii'),
        tab === 'rok' ? null : el('button', { class: 'btn ghost', onclick: () => editView(panel, id) }, 'Edytuj zadanie')));
    }
    panel.replaceChildren(...parts);
  }

  function changeView(panel, id) {
    panel.replaceChildren(...header(id), el('div', { class: 'actions' },
      el('button', { class: 'btn primary', onclick: () => pick(camera, id) }, 'Zrób zdjęcie'),
      el('button', { class: 'btn', onclick: () => pick(gallery, id) }, 'Wybierz z galerii'),
      el('button', { class: 'btn ghost', onclick: () => mainView(panel, id) }, 'Wróć')));
  }

  function editView(panel, id) {
    const { tab, index } = parseTileId(id);
    const input = el('input', { type: 'text', class: 'field', 'aria-label': 'Treść zadania', maxlength: '60' });
    input.value = tileLabel(state, id, tab, index);
    const original = tab === 'rok' ? '' : state.tasks[tab][index];
    const submit = async () => {
      const text = input.value.trim();
      const rec = state.tiles.get(id) ?? { id, photo: null, crop: null, task: null, exportedAt: null, updatedAt: 0 };
      await save({ ...rec, task: text && text !== original ? text : null, updatedAt: Date.now() });
      render(); mainView(panel, id);
    };
    panel.replaceChildren(...header(id), el('form', { class: 'edit', onsubmit: e => { e.preventDefault(); submit(); } },
      input,
      original ? el('p', { class: 'hint' }, `Oryginalnie: „${original}”. Zostaw puste, żeby wrócić.`) : null,
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn', onclick: () => mainView(panel, id) }, 'Anuluj'),
        el('button', { type: 'submit', class: 'btn primary' }, 'Zapisz'))));
    input.focus();
  }

  function deleteView(panel, id) {
    panel.replaceChildren(...header(id), el('p', { class: 'confirm' }, 'Na pewno usunąć to zdjęcie?'),
      el('p', { class: 'hint' }, 'Zniknie z apki. Jeśli było już wydrukowane, odbitka zostaje.'),
      el('div', { class: 'row' },
        el('button', { class: 'btn', onclick: () => mainView(panel, id) }, 'Nie'),
        el('button', { class: 'btn danger', onclick: async () => {
          const rec = state.tiles.get(id);
          if (rec?.task) await save({ ...rec, photo: null, thumb: null, mini: null, addedAt: null, crop: null, exportedAt: null, updatedAt: Date.now() });
          else { await store.delete(id); state.tiles.delete(id); }
          render(); app.closeSheet();
        } }, 'Tak, usuń')));
  }

  function cropView(panel, id) {
    buildCropper(panel, state.tiles.get(id), {
      onSave: async crop => { await save({ ...state.tiles.get(id), crop, updatedAt: Date.now() }); render(); mainView(panel, id); },
      onCancel: () => mainView(panel, id),
    });
  }

  async function save(rec) {
    if (!rec.photo && !rec.task) { await store.delete(rec.id); state.tiles.delete(rec.id); return; }
    await store.put(rec); state.tiles.set(rec.id, rec);
  }

  document.addEventListener('tile-open', e => {
    const { id } = e.detail;
    app.sheet = openSheet(panel => mainView(panel, id), { label: 'Kafelek' });
  });
}

function showBingo(tab) {
  const m = MONTHS.find(x => x.id === tab);
  const box = el('div', { class: 'bingo', role: 'status' },
    el('div', { class: 'bingo-card' }, el('strong', {}, 'BINGO!'), el('span', {}, `${m.name} skompletowany`)));
  const close = () => box.remove();
  box.addEventListener('click', close);
  setTimeout(close, 4000);
  document.getElementById('layer').append(box);
}

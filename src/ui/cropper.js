import { el } from './sheet.js';
import { decodeImage } from '../image.js';
import { defaultCrop, zoomCrop, panCrop, cropStyle } from '../crop.js';

/** Fill panel with a crop editor. onSave(crop) is called with the new crop. */
export async function buildCropper(panel, rec, { onSave, onCancel }) {
  const img = await decodeImage(rec.photo);
  const W = img.naturalWidth, H = img.naturalHeight;
  const base = defaultCrop(W, H);
  let crop = rec.crop ?? base;
  const zoomOf = c => base.w / c.w;

  const pic = el('img', { alt: '', draggable: false });
  pic.src = img.src = URL.createObjectURL(rec.photo);
  const frame = el('div', { class: 'crop-frame' }, pic);
  const slider = el('input', { type: 'range', min: '1', max: '3', step: '0.01', 'aria-label': 'Powiększenie' });
  slider.value = String(zoomOf(crop));
  const paint = () => { pic.style.cssText = 'position:absolute;' + cropStyle(crop); };
  paint();

  slider.addEventListener('input', () => {
    crop = zoomCrop(crop, Number(slider.value), W, H, { cx: crop.x + crop.w / 2, cy: crop.y + crop.h / 2 });
    paint();
  });
  let last = null;
  frame.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; frame.setPointerCapture(e.pointerId); });
  frame.addEventListener('pointermove', e => {
    if (!last) return;
    const r = frame.getBoundingClientRect();
    crop = panCrop(crop, -((e.clientX - last[0]) / r.width) * crop.w, -((e.clientY - last[1]) / r.height) * crop.h);
    last = [e.clientX, e.clientY]; paint();
  });
  const end = () => { last = null; };
  frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);

  const done = () => URL.revokeObjectURL(pic.src);
  panel.replaceChildren(
    el('p', { class: 'sheet-title' }, 'Kadr do druku'),
    el('p', { class: 'hint' }, 'Przesuń zdjęcie palcem, suwakiem przybliż.'),
    frame,
    el('label', { class: 'zoom' }, el('span', {}, '−'), slider, el('span', {}, '+')),
    el('div', { class: 'row' },
      el('button', { class: 'btn', onclick: () => { done(); onCancel(); } }, 'Anuluj'),
      el('button', { class: 'btn primary', onclick: () => { done(); onSave(crop); } }, 'Zapisz kadr')),
  );
}

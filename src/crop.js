// Crop = fractions of the photo {x, y, w, h} in 0..1, always matching the card's photo window aspect.
export const WINDOW = { w: 660, h: 792 };
export const WINDOW_ASPECT = WINDOW.w / WINDOW.h;

export function defaultCrop(imgW, imgH, aspect = WINDOW_ASPECT) {
  if (imgW / imgH > aspect) {
    const w = (imgH * aspect) / imgW;
    return { x: (1 - w) / 2, y: 0, w, h: 1 };
  }
  const h = imgW / aspect / imgH;
  return { x: 0, y: (1 - h) / 2, w: 1, h };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Zoom relative to the default crop (zoom >= 1), keeping centre (cx, cy) when possible. */
export function zoomCrop(_current, zoom, imgW, imgH, { cx, cy }) {
  const base = defaultCrop(imgW, imgH);
  const z = Math.max(1, zoom);
  const w = base.w / z, h = base.h / z;
  return { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w, h };
}

/** Move by (dx, dy) in photo fractions, clamped so the crop stays inside the photo. */
export function panCrop(c, dx, dy) {
  return { ...c, x: clamp(c.x + dx, 0, 1 - c.w), y: clamp(c.y + dy, 0, 1 - c.h) };
}

/** CSS for an <img> inside a window so that exactly the crop is visible. */
export function cropStyle(c) {
  return `width:${100 / c.w}%;height:${100 / c.h}%;left:${(-c.x / c.w) * 100}%;top:${(-c.y / c.h) * 100}%;object-fit:fill`;
}

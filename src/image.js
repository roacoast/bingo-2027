// Turn a camera/gallery file into a stored JPEG: upright (EXIF applied by the browser), longest side <= 2400.
export const MAX_SIDE = 2400;
export const THUMB_SIDE = 480;
export const MINI_SIDE = 140; // calendar cells

export async function decodeImage(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

export async function normalizePhoto(file, max = MAX_SIDE) {
  const img = await decodeImage(file);
  const W = img.naturalWidth, H = img.naturalHeight;
  const s = Math.min(1, max / Math.max(W, H));
  const w = Math.round(W * s), h = Math.round(H * s);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
  const thumb = await thumbFrom(c, w, h);
  const mini = await thumbFrom(c, w, h, MINI_SIDE);
  c.width = c.height = 0; // free memory on iOS
  return { blob, thumb, mini, width: w, height: h };
}

async function thumbFrom(source, W, H, max = THUMB_SIDE) {
  const s = Math.min(1, max / Math.max(W, H));
  const t = document.createElement('canvas');
  t.width = Math.round(W * s); t.height = Math.round(H * s);
  const g = t.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, t.width, t.height);
  const blob = await new Promise(ok => t.toBlob(ok, 'image/jpeg', 0.8));
  t.width = t.height = 0;
  return blob;
}

/** Both previews from one decode of a stored photo. */
export async function makeThumbs(photo) {
  const img = await decodeImage(photo);
  const thumb = await thumbFrom(img, img.naturalWidth, img.naturalHeight, THUMB_SIDE);
  const mini = await thumbFrom(img, img.naturalWidth, img.naturalHeight, MINI_SIDE);
  return { thumb, mini };
}

/** Small preview made from a stored photo (grid: THUMB_SIDE, calendar: MINI_SIDE). */
export async function makeThumb(photo, side = THUMB_SIDE) {
  const img = await decodeImage(photo);
  return thumbFrom(img, img.naturalWidth, img.naturalHeight, side);
}

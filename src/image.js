// Turn a camera/gallery file into a stored JPEG: upright (EXIF applied by the browser), longest side <= 2400.
export const MAX_SIDE = 2400;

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
  c.width = c.height = 0; // free memory on iOS
  return { blob, width: w, height: h };
}

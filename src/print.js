import { SHEET, CARD, PHOTO, BAND, cardSlots, cutMarks } from './geometry.js';
import { decodeImage } from './image.js';

const LABEL_FONT = px => `600 ${px}px Caveat, "Bradley Hand", cursive`;
const SUB_FONT = '500 24px "DM Sans", system-ui, sans-serif';

async function fontsReady() {
  try { await Promise.all([document.fonts.load(LABEL_FONT(60), 'ąćęłńóśźż'), document.fonts.load(SUB_FONT, 'ąę')]); } catch {}
  await document.fonts.ready;
}

function fitLabel(g, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean);
  for (let px = 64; px >= 34; px -= 2) {
    g.font = LABEL_FONT(px);
    if (g.measureText(text).width <= maxW) return { px, lines: [text] };
    // try two lines, best split
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const w = Math.max(g.measureText(a).width, g.measureText(b).width);
      if (w <= maxW && (!best || w < best.w)) best = { w, lines: [a, b] };
    }
    if (best && px <= 52) return { px, lines: best.lines };
  }
  g.font = LABEL_FONT(34);
  let t = text;
  while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return { px: 34, lines: [t + '…'] };
}

/** Draw one card (portrait, CARD size) onto g at the current transform. */
function drawCard(g, img, crop, label, sub) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, CARD.w, CARD.h);
  const W = img.naturalWidth, H = img.naturalHeight;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, crop.x * W, crop.y * H, crop.w * W, crop.h * H, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cx = CARD.w / 2;
  if (label) {
    const { px, lines } = fitLabel(g, label, PHOTO.w - 20);
    g.font = LABEL_FONT(px); g.fillStyle = '#2B2420';
    const top = BAND.y + (lines.length === 1 ? 92 : 66);
    lines.forEach((l, i) => g.fillText(l, cx, top + i * (px * 0.95)));
  }
  if (sub) { g.font = SUB_FONT; g.fillStyle = '#8A7F75'; g.fillText(sub, cx, BAND.y + 178); }
}

/** cards: [{tab, photo: Blob, crop, label, sub}] → File[] (JPEG sheets, 2 cards each). */
export async function renderSheets(cards) {
  await fontsReady();
  const files = [];
  const slots = cardSlots();
  for (let s = 0; s * 2 < cards.length; s++) {
    const pair = cards.slice(s * 2, s * 2 + 2);
    const c = document.createElement('canvas');
    c.width = SHEET.w; c.height = SHEET.h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, SHEET.w, SHEET.h);
    for (let i = 0; i < pair.length; i++) {
      const card = pair[i], slot = slots[i];
      const img = await decodeImage(card.photo);
      g.save();
      g.translate(slot.x + slot.w, slot.y);
      g.rotate(Math.PI / 2);
      drawCard(g, img, card.crop, card.label, card.sub);
      g.restore();
    }
    g.strokeStyle = '#9A9A9A'; g.lineWidth = 2;
    for (const m of cutMarks(pair.length)) { g.beginPath(); g.moveTo(m.x1, m.y1); g.lineTo(m.x2, m.y2); g.stroke(); }
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92));
    c.width = c.height = 0;
    files.push(new File([blob], `bingo2027-${pair[0].tab}-${s + 1}.jpg`, { type: 'image/jpeg' }));
  }
  return files;
}

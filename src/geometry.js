// Print geometry at 12 px/mm. Sheet = 10x15 cm Rossmann print, card = 63x88 mm (trading-card pocket).
export const SHEET = { w: 1200, h: 1800 };
export const CARD = { w: 756, h: 1056 };
export const PHOTO = { x: 48, y: 48, w: 660, h: 792 }; // photo window inside the card
export const BAND = { y: PHOTO.y + PHOTO.h, h: CARD.h - PHOTO.y - PHOTO.h }; // 216 px caption band

const SIDE = (SHEET.w - CARD.h) / 2;             // 72
const GAP = (SHEET.h - 2 * CARD.w) / 3;          // 96

export function cardSlots() {
  return [0, 1].map(i => ({ x: SIDE, y: GAP + i * (CARD.w + GAP), w: CARD.h, h: CARD.w, rotate: 90 }));
}

/** Card coordinates (portrait card) → sheet coordinates for a slot rotated 90° clockwise. */
export function cardToSheet(slot, cx, cy) {
  return { x: slot.x + slot.w - cy, y: slot.y + cx };
}

const OFF = 8, LEN = 40;
/** Short corner lines in the margins, only around the used slots. */
export function cutMarks(slotCount) {
  const marks = [];
  for (const s of cardSlots().slice(0, slotCount)) {
    for (const x of [s.x, s.x + s.w]) for (const y of [s.y, s.y + s.h]) {
      const dx = x === s.x ? -1 : 1, dy = y === s.y ? -1 : 1;
      marks.push({ x1: x + dx * OFF, y1: y, x2: x + dx * (OFF + LEN), y2: y });   // horizontal, outside
      marks.push({ x1: x, y1: y + dy * OFF, x2: x, y2: y + dy * (OFF + LEN) });   // vertical, outside
    }
  }
  return marks;
}

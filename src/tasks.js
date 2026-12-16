export const MONTHS = [
  ['Styczeń', 'Sty'], ['Luty', 'Lut'], ['Marzec', 'Mar'], ['Kwiecień', 'Kwi'],
  ['Maj', 'Maj'], ['Czerwiec', 'Cze'], ['Lipiec', 'Lip'], ['Sierpień', 'Sie'],
  ['Wrzesień', 'Wrz'], ['Październik', 'Paź'], ['Listopad', 'Lis'], ['Grudzień', 'Gru'],
].map(([name, short], i) => ({ id: 'm' + String(i + 1).padStart(2, '0'), name, short }));

export const TILES_PER_MONTH = 9;

const byName = new Map(MONTHS.map(m => [m.name.toLocaleLowerCase('pl'), m.id]));

export function parseTasks(text) {
  const out = {};
  for (const m of MONTHS) out[m.id] = [];
  let current = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const h = line.match(/^\[\s*(.+?)\s*\]$/);
    if (h) { current = byName.get(h[1].toLocaleLowerCase('pl')) ?? null; continue; }
    if (current && out[current].length < TILES_PER_MONTH) out[current].push(line);
  }
  for (const m of MONTHS) {
    for (let i = out[m.id].length; i < TILES_PER_MONTH; i++) out[m.id].push(`Zadanie ${i + 1}`);
  }
  return out;
}

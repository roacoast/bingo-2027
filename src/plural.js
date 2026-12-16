/** Polish plural: 1 → one, 2-4 (not 12-14) → few, rest → many. */
export function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}
export const photos = n => `${n} ${plural(n, 'zdjęcie', 'zdjęcia', 'zdjęć')}`;
export const sheets = n => `${n} ${plural(n, 'arkusz', 'arkusze', 'arkuszy')}`;
export const items = n => `${n} ${plural(n, 'pozycję', 'pozycje', 'pozycji')}`;

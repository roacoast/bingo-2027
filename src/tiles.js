export const tileId = (tab, index) => `${tab}-${index}`;

export function parseTileId(id) {
  const i = id.lastIndexOf('-');
  return { tab: id.slice(0, i), index: Number(id.slice(i + 1)) };
}

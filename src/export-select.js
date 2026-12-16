import { parseTileId } from './tiles.js';

const tabRank = tab => (tab === 'rok' ? 99 : Number(tab.slice(1)));

export function sortRecords(recs) {
  return [...recs].sort((a, b) => {
    const A = parseTileId(a.id), B = parseTileId(b.id);
    return tabRank(A.tab) - tabRank(B.tab) || A.index - B.index;
  });
}

export const selectNew = recs => sortRecords(recs.filter(r => r.photo && !r.exportedAt));

export const selectMonth = (recs, tab) => sortRecords(recs.filter(r => r.photo && parseTileId(r.id).tab === tab));

// Tile records live in IndexedDB on the phone only.
// TileRecord = { id, photo: Blob|null, crop: {x,y,w,h}|null, task: string|null, exportedAt: number|null, updatedAt: number }
const DB = 'bingo2027', OS = 'tiles';

// Photos are stored as raw bytes, not Blobs: WebKit refuses Blobs in IndexedDB in some modes.
async function pack(rec) {
  if (!(rec.photo instanceof Blob)) return { ...rec, photo: null };
  return { ...rec, photo: { bytes: await rec.photo.arrayBuffer(), type: rec.photo.type || 'image/jpeg' } };
}
function unpack(rec) {
  if (!rec) return rec;
  return { ...rec, photo: rec.photo ? new Blob([rec.photo.bytes], { type: rec.photo.type }) : null };
}

const req = r => new Promise((ok, fail) => { r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });

function open() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(OS, { keyPath: 'id' });
  return req(r);
}

export async function openStore() {
  const db = await open();
  const tx = (mode, fn) => new Promise((ok, fail) => {
    const t = db.transaction(OS, mode);
    const out = fn(t.objectStore(OS));
    t.oncomplete = async () => ok(await out);
    t.onerror = () => fail(t.error);
    t.onabort = () => fail(t.error || new Error('transaction aborted'));
  });
  return {
    get: async id => unpack(await tx('readonly', s => req(s.get(id)))),
    put: async rec => { const p = await pack(rec); return tx('readwrite', s => { s.put(p); }); },
    delete: id => tx('readwrite', s => { s.delete(id); }),
    all: async () => (await tx('readonly', s => req(s.getAll()))).map(unpack),
    clear: () => tx('readwrite', s => { s.clear(); }),
    putMany: async recs => { const ps = await Promise.all(recs.map(pack)); return tx('readwrite', s => { for (const p of ps) s.put(p); }); },
  };
}

export async function requestPersistence() {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return Boolean(await navigator.storage?.persist?.());
  } catch { return false; }
}

// Tile records live in IndexedDB on the phone only.
// TileRecord = { id, photo: Blob|null, thumb?: Blob|null, mini?: Blob|null, addedAt?: number, crop: {x,y,w,h}|null, task: string|null, exportedAt: number|null, updatedAt: number }
const DB = 'bingo2027', OS = 'tiles';

// Photos are stored as raw bytes, not Blobs: WebKit refuses Blobs in IndexedDB in some modes.
const packBlob = async b => (b instanceof Blob ? { bytes: await b.arrayBuffer(), type: b.type || 'image/jpeg' } : null);
const unpackBlob = p => (p ? new Blob([p.bytes], { type: p.type }) : null);
async function pack(rec) { return { ...rec, photo: await packBlob(rec.photo), thumb: await packBlob(rec.thumb), mini: await packBlob(rec.mini) }; }
function unpack(rec) { return rec && { ...rec, photo: unpackBlob(rec.photo), thumb: unpackBlob(rec.thumb), mini: unpackBlob(rec.mini) }; }

const req = r => new Promise((ok, fail) => { r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });

function open() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(OS, { keyPath: 'id' });
  return req(r);
}

export async function openStore() {
  let db = await open();
  const watch = d => { d.onclose = () => { if (db === d) db = null; }; d.onversionchange = () => d.close(); return d; };
  watch(db);

  function run(mode, fn) {
    return new Promise((ok, fail) => {
      const t = db.transaction(OS, mode);
      let out;
      // A request that throws (e.g. a record without id) must roll back everything queued before it.
      try { out = fn(t.objectStore(OS)); } catch (e) { try { t.abort(); } catch {} fail(e); return; }
      t.oncomplete = async () => ok(await out);
      t.onerror = () => fail(t.error);
      t.onabort = () => fail(t.error || new Error('transaction aborted'));
    });
  }
  // iOS drops the connection after long background time: reopen once and retry.
  async function tx(mode, fn) {
    if (!db) db = watch(await open());
    try { return await run(mode, fn); }
    catch (e) {
      if (!(e?.name === 'InvalidStateError' || e?.name === 'UnknownError' || /connection|closing/i.test(e?.message ?? ''))) throw e;
      db = watch(await open());
      return run(mode, fn);
    }
  }
  return {
    get: async id => unpack(await tx('readonly', s => req(s.get(id)))),
    put: async rec => { const p = await pack(rec); return tx('readwrite', s => { s.put(p); }); },
    delete: id => tx('readwrite', s => { s.delete(id); }),
    all: async () => (await tx('readonly', s => req(s.getAll()))).map(unpack),
    clear: () => tx('readwrite', s => { s.clear(); }),
    putMany: async recs => { const ps = await Promise.all(recs.map(pack)); return tx('readwrite', s => { for (const p of ps) s.put(p); }); },
    /** Clear and write in ONE transaction: if any record fails, nothing changes. */
    replaceAll: async recs => { const ps = await Promise.all(recs.map(pack)); return tx('readwrite', s => { s.clear(); for (const p of ps) s.put(p); }); },
    _db: () => db,
  };
}

export async function requestPersistence() {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return Boolean(await navigator.storage?.persist?.());
  } catch { return false; }
}

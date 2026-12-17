import { zipSync, unzipSync, strToU8, strFromU8 } from '../vendor/fflate.js';

const pad = n => String(n).padStart(2, '0');

/** All tile records → one .zip File: data.json + photos/<id>.jpg (stored, not compressed). */
export async function makeBackup(records, now = new Date()) {
  const files = {};
  const data = { app: 'bingo2027', version: 1, created: now.toISOString(), records: [] };
  for (const r of records) {
    const path = r.photo ? `photos/${r.id}.jpg` : null;
    if (path) files[path] = [new Uint8Array(await r.photo.arrayBuffer()), { level: 0 }];
    data.records.push({ id: r.id, crop: r.crop, task: r.task, exportedAt: r.exportedAt, updatedAt: r.updatedAt, addedAt: r.addedAt ?? null, photo: path, type: r.photo?.type ?? null });
  }
  files['data.json'] = strToU8(JSON.stringify(data));
  const name = `bingo2027-kopia-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.zip`;
  return new File([zipSync(files, { level: 0 })], name, { type: 'application/zip' });
}

export class NotABackup extends Error {}
const VALID_ID = /^(m(0[1-9]|1[0-2])|rok)-\d{1,4}$/;

/** Parse a backup file into tile records (does not touch the store). */
export async function readBackup(file) {
  let entries, data;
  try {
    entries = unzipSync(new Uint8Array(await file.arrayBuffer()));
    data = JSON.parse(strFromU8(entries['data.json']));
  } catch { throw new NotABackup(); }
  if (data?.app !== 'bingo2027' || !Array.isArray(data.records)) throw new NotABackup();
  if (!data.records.every(r => typeof r?.id === 'string' && VALID_ID.test(r.id))) throw new NotABackup();
  // A photo listed in data.json but missing from the zip means the copy is damaged: refuse it whole.
  if (data.records.some(r => r.photo && !entries[r.photo])) throw new NotABackup();
  return data.records.map(r => ({
    id: r.id, crop: r.crop ?? null, task: r.task ?? null, exportedAt: r.exportedAt ?? null, updatedAt: r.updatedAt ?? 0, addedAt: r.addedAt ?? null,
    photo: r.photo ? new Blob([entries[r.photo]], { type: r.type || 'image/jpeg' }) : null,
  }));
}

/** Replace everything in the store with the backup's records. Returns the count. */
export async function restoreBackup(file, store) {
  const records = await readBackup(file);
  await store.replaceAll(records);
  return records.length;
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, readBackup, NotABackup } from '../src/backup.js';
import { zipSync, unzipSync, strToU8 } from '../vendor/fflate.js';

const photo = () => new Blob([new Uint8Array([255, 216, 1, 2, 3])], { type: 'image/jpeg' });

test('backup keeps addedAt (when the photo was added) through a round trip', async () => {
  const f = await makeBackup([{ id: 'm01-0', photo: photo(), crop: null, task: null, exportedAt: null, updatedAt: 50, addedAt: 7 }]);
  const [r] = await readBackup(f);
  assert.equal(r.addedAt, 7);
  assert.equal(r.updatedAt, 50);
});

test('a backup whose zip lost a photo is rejected, never half-restored', async () => {
  const f = await makeBackup([{ id: 'm01-0', photo: photo(), updatedAt: 1 }, { id: 'm01-1', photo: photo(), updatedAt: 2 }]);
  const entries = unzipSync(new Uint8Array(await f.arrayBuffer()));
  delete entries['photos/m01-1.jpg'];
  const broken = new File([zipSync(entries)], 'kopia.zip');
  await assert.rejects(readBackup(broken), NotABackup);
});

test('records without a photo (only an edited task) still restore', async () => {
  const f = await makeBackup([{ id: 'm02-3', photo: null, task: 'Moje', updatedAt: 3 }]);
  const [r] = await readBackup(f);
  assert.equal(r.photo, null);
  assert.equal(r.task, 'Moje');
});

test('a data.json pointing at a built-in name ("constructor") is not a valid photo', async () => {
  const f = await makeBackup([{ id: 'm01-0', photo: photo(), updatedAt: 1 }]);
  const entries = unzipSync(new Uint8Array(await f.arrayBuffer()));
  const data = JSON.parse(new TextDecoder().decode(entries['data.json']));
  data.records[0].photo = 'constructor';
  entries['data.json'] = strToU8(JSON.stringify(data));
  delete entries['photos/m01-0.jpg'];
  await assert.rejects(readBackup(new File([zipSync(entries)], 'k.zip')), NotABackup);
});

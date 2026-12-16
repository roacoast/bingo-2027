import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const assets = JSON.parse(sw.match(/const ASSETS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
const walk = d => readdirSync(join(root, d)).flatMap(f => statSync(join(root, d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);

test('sw.js has a VERSION used in the cache name', () => {
  assert.match(sw, /const VERSION = '[^']+';/);
  assert.match(sw, /`bingo-\$\{VERSION\}`/);
});

test('every precached asset exists', () => {
  for (const a of assets) assert.ok(a === './' || existsSync(join(root, a)), `missing ${a}`);
});

test('every app file is precached', () => {
  const need = ['index.html', 'styles.css', 'manifest.webmanifest', 'zadania.txt', 'dedykacja.txt', 'assets/fonts.css',
    ...walk('src'), ...walk('vendor').filter(f => f.endsWith('.js')), ...walk('assets/fonts'), ...walk('icons')];
  for (const f of need) assert.ok(assets.includes(f), `not precached: ${f}`);
});

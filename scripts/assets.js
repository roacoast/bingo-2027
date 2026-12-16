// Rewrites the ASSETS list in sw.js from the files on disk: node scripts/assets.js
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const root = new URL('..', import.meta.url).pathname;
const walk = d => readdirSync(join(root, d)).flatMap(f => statSync(join(root, d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const files = ['index.html', 'styles.css', 'manifest.webmanifest', 'zadania.txt', 'dedykacja.txt', 'assets/fonts.css',
  ...walk('src'), ...walk('assets/fonts'), ...walk('icons'), ...walk('vendor').filter(f => f.endsWith('.js'))].sort();
const list = ['./', ...files].map(f => `  '${f}'`).join(',\n');
// VERSION = hash of every cached file, so any change ships to phones without a manual bump.
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 10);
const sw = readFileSync(join(root, 'sw.js'), 'utf8')
  .replace(/const ASSETS = \[[\s\S]*?\];/, `const ASSETS = [\n${list},\n];`)
  .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`);
writeFileSync(join(root, 'sw.js'), sw);
console.log(files.length + 1, 'assets, version', version);

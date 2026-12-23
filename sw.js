// Offline cache. Run `node scripts/assets.js` before every release: it refreshes ASSETS and VERSION.
const VERSION = '86c115351c';
const CACHE = `bingo-${VERSION}`;
const ASSETS = [
  './',
  'assets/fonts.css',
  'assets/fonts/Caveat-4230ff.woff2',
  'assets/fonts/Caveat-6b2267.woff2',
  'assets/fonts/DMSans-33d679.woff2',
  'assets/fonts/DMSans-b9df62.woff2',
  'assets/fonts/InstrumentSerif-4bed00.woff2',
  'assets/fonts/InstrumentSerif-99cc6e.woff2',
  'assets/fonts/InstrumentSerif-a20ac7.woff2',
  'assets/fonts/InstrumentSerif-fa1a1a.woff2',
  'dedykacja.txt',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'index.html',
  'manifest.webmanifest',
  'src/app.js',
  'src/backup.js',
  'src/crop.js',
  'src/export-select.js',
  'src/geometry.js',
  'src/home.js',
  'src/image.js',
  'src/main.js',
  'src/plural.js',
  'src/print.js',
  'src/remind.js',
  'src/store.js',
  'src/tasks.js',
  'src/tiles.js',
  'src/ui/calendar.js',
  'src/ui/cropper.js',
  'src/ui/export.js',
  'src/ui/month.js',
  'src/ui/rok.js',
  'src/ui/settings.js',
  'src/ui/sheet.js',
  'src/ui/start.js',
  'src/ui/tile-sheet.js',
  'src/ui/welcome.js',
  'src/update.js',
  'styles.css',
  'vendor/fflate.js',
  'zadania.txt',
];
// Editable texts may change without a release: served from cache, refreshed in the background (seen on next open).
const REVALIDATE = ['zadania.txt', 'dedykacja.txt'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('bingo-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (REVALIDATE.some(n => url.pathname.endsWith('/' + n))) {
    // Answer from cache at once (no waiting on a weak connection), refresh the cache in the background.
    const refresh = fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(url.pathname.slice(url.pathname.lastIndexOf('/') + 1), copy)); }
      return r;
    });
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || refresh));
    e.waitUntil(refresh.catch(() => {}));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

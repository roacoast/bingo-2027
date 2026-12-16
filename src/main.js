import { start } from './app.js';
import { onNewVersion } from './update.js';
import { initTileSheet } from './ui/tile-sheet.js';
import { initExport } from './ui/export.js';
import { initSettings } from './ui/settings.js';
import { initWelcome } from './ui/welcome.js';

start([initTileSheet, initExport, initSettings, initWelcome]);

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  const loadedAt = Date.now();
  navigator.serviceWorker.register('sw.js').then(reg => {
    // Check for a new version whenever the app comes back to the front.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(e => console.warn('sw', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (onNewVersion({ hadController, msSinceLoad: Date.now() - loadedAt }) === 'reload') location.reload();
  });
}

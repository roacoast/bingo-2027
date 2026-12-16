import { start } from './app.js';
import { initTileSheet } from './ui/tile-sheet.js';
import { initExport } from './ui/export.js';
import { initSettings } from './ui/settings.js';
import { initWelcome } from './ui/welcome.js';

start([initTileSheet, initExport, initSettings, initWelcome]);

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  const loadedAt = Date.now();
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
  // A new version took over: reload right away if we just opened, otherwise when the app goes to background.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (Date.now() - loadedAt < 5000) location.reload();
    else document.addEventListener('visibilitychange', () => { if (document.hidden) location.reload(); }, { once: true });
  });
}

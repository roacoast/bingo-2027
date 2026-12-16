import { start } from './app.js';
import { initTileSheet } from './ui/tile-sheet.js';
import { initExport } from './ui/export.js';
import { initSettings } from './ui/settings.js';
import { initWelcome } from './ui/welcome.js';

start([initTileSheet, initExport, initSettings, initWelcome]);

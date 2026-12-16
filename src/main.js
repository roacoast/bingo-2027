import { start } from './app.js';
import { initTileSheet } from './ui/tile-sheet.js';
import { initExport } from './ui/export.js';

start([initTileSheet, initExport]);

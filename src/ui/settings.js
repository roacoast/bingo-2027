import { el, openSheet } from './sheet.js';
import { makeBackup, readBackup, NotABackup } from '../backup.js';
import { photos, items } from '../plural.js';

export function initSettings(app) {
  const { state, store } = app;
  const input = el('input', { type: 'file', accept: '.zip,application/zip', hidden: true });
  document.body.append(input);

  function view(panel, msg) {
    const n = [...state.tiles.values()].filter(r => r.photo).length;
    const last = localStorage.getItem('lastBackup');
    panel.replaceChildren(
      el('p', { class: 'sheet-title' }, 'Ustawienia'),
      msg ? el('p', { class: msg.ok ? 'okmsg' : 'warn' }, msg.text) : null,
      el('section', { class: 'set' },
        el('h3', {}, 'Kopia zapasowa'),
        el('p', { class: 'hint' }, `Zdjęcia są tylko w tym telefonie (${n}). Kopia to jeden plik — zapisz go w iCloud Drive („Zachowaj w Plikach”).`),
        app.persisted ? null : el('p', { class: 'warn' }, 'iPhone może usunąć dane apki, gdy zabraknie miejsca. Rób kopię zapasową co miesiąc.'),
        el('p', { class: 'hint' }, last ? `Ostatnia kopia: ${new Date(Number(last)).toLocaleDateString('pl-PL')}` : 'Nie zrobiono jeszcze kopii.'),
        el('div', { class: 'actions' },
          el('button', { class: 'btn primary', onclick: () => backup(panel) }, 'Zrób kopię zapasową'),
          el('button', { class: 'btn', onclick: () => { input.value = ''; input.onchange = () => restore(panel, input.files[0]); input.click(); } }, 'Przywróć z kopii'))),
      el('section', { class: 'set' },
        el('h3', {}, 'Ważne'),
        el('p', { class: 'hint' }, 'Usunięcie ikony apki z ekranu kasuje też zdjęcia. Przed zmianą telefonu zrób kopię i przywróć ją na nowym.')),
      el('button', { class: 'btn ghost', onclick: () => app.closeSheet() }, 'Zamknij'));
  }

  async function backup(panel) {
    panel.replaceChildren(el('p', { class: 'sheet-title busy' }, 'Pakuję zdjęcia…'));
    let file;
    try { file = await makeBackup([...state.tiles.values()]); }
    catch (e) { console.error(e); view(panel, { ok: false, text: 'Nie udało się zrobić kopii. Spróbuj jeszcze raz; jeśli się powtarza, zwolnij miejsce w telefonie.' }); return; }
    const mb = (file.size / 1048576).toFixed(1).replace('.', ',');
    const saved = () => { localStorage.setItem('lastBackup', String(Date.now())); view(panel, { ok: true, text: 'Kopia zapisana.' }); };
    const share = navigator.canShare?.({ files: [file] }) && navigator.share;
    panel.replaceChildren(
      el('p', { class: 'sheet-title' }, 'Kopia gotowa'),
      el('p', { class: 'hint' }, `${file.name} · ${mb} MB. Wybierz „Zachowaj w Plikach” i folder w iCloud Drive.`),
      el('div', { class: 'actions' },
        share
          ? el('button', { class: 'btn primary', onclick: async () => { try { await navigator.share({ files: [file] }); saved(); } catch (e) { if (e.name !== 'AbortError') console.error(e); } } }, 'Zapisz kopię')
          : (() => { const a = el('a', { class: 'btn primary', download: file.name, onclick: () => setTimeout(saved, 500) }, 'Pobierz kopię'); a.href = URL.createObjectURL(file); return a; })(),
        el('button', { class: 'btn ghost', onclick: () => view(panel) }, 'Wróć')));
  }

  async function restore(panel, file) {
    if (!file) return;
    let records;
    try { records = await readBackup(file); }
    catch (e) { view(panel, { ok: false, text: e instanceof NotABackup ? 'To nie jest kopia Bingo 2027. Wybierz plik .zip zrobiony w ustawieniach.' : 'Nie udało się odczytać pliku.' }); return; }
    const now = [...state.tiles.values()].filter(r => r.photo).length;
    panel.replaceChildren(
      el('p', { class: 'sheet-title' }, 'Przywrócić kopię?'),
      el('p', { class: 'hint' }, `W kopii: ${photos(records.filter(r => r.photo).length)}. Obecne zdjęcia w apce (${now}) zostaną zastąpione.`),
      el('div', { class: 'row' },
        el('button', { class: 'btn', onclick: () => view(panel) }, 'Anuluj'),
        el('button', { class: 'btn primary', onclick: async () => {
          panel.replaceChildren(el('p', { class: 'sheet-title busy' }, 'Przywracam…'));
          try { await store.replaceAll(records); }
          catch (e) { console.error(e); view(panel, { ok: false, text: 'Nie udało się przywrócić kopii. Obecne zdjęcia zostały bez zmian. Zwolnij miejsce w telefonie i spróbuj ponownie.' }); return; }
          state.tiles.clear(); for (const r of records) state.tiles.set(r.id, r);
          app.render(); app.ensureThumbs();
          view(panel, { ok: true, text: `Przywrócono ${items(records.length)} z kopii.` });
        } }, 'Tak, przywróć')));
  }

  document.querySelector('[data-action=settings]').addEventListener('click', () => openSheet(p => view(p), { label: 'Ustawienia' }));
}

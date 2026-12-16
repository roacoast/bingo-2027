import { el, openSheet } from './sheet.js';

function shareIcon() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '15'); s.setAttribute('height', '15'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
  s.style.verticalAlign = '-2px';
  return s;
}

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

export async function initWelcome(app) {
  if (!isInstalled() && isIOS()) {
    const hint = el('p', { class: 'install-hint' },
      el('strong', {}, 'Zanim dodasz zdjęcia: '), 'Udostępnij ', shareIcon(), ' → „Dodaj do ekranu początkowego”. Zdjęcia dodane tutaj w Safari nie przejdą do apki.');
    document.querySelector('.tabs').before(hint);
  }
  if (localStorage.getItem('welcomed')) return;
  let text = '';
  try { const r = await fetch('dedykacja.txt', { cache: 'no-cache' }); if (r.ok) text = (await r.text()).trim(); } catch {}
  app.afterStart = () => openSheet((panel, close) => {
    panel.classList.add('welcome');
    panel.replaceChildren(
      el('p', { class: 'sheet-kicker' }, 'Bingo 2027'),
      el('div', { class: 'dedication' }, ...(text || ' ').split(/\n+/).map(l => el('p', {}, l))),
      el('ol', { class: 'steps' },
        el('li', {}, 'Każdy miesiąc to plansza 3×3 z zadaniami. Kliknij kafelek, zrób albo wybierz zdjęcie.'),
        el('li', {}, 'Pełna plansza to BINGO. Zakładka „Rok” jest na zdjęcia spoza planszy.'),
        el('li', {}, '„Eksportuj do druku” robi arkusze 10×15 do Rossmanna, a karty idą do segregatora.')),
      el('button', { class: 'btn primary', onclick: () => { localStorage.setItem('welcomed', '1'); close(); } }, 'Zaczynamy'));
  }, { label: 'Powitanie' });
}

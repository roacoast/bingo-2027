# Bingo 2027

Fotograficzne bingo na 2027 rok (PWA na iPhone'a).

- `zadania.txt`: 9 zadań pod każdym `[Miesiącem]`. Wypełnia autor prezentu.
- `dedykacja.txt`: tekst na ekran powitalny.
- Przed każdą publikacją: `node scripts/assets.js` (lista plików offline + wersja), potem `git push`.
- Testy: `npm test` (logika) i `npx playwright test` (WebKit iPhone 13 + Chromium offline).
- Lokalnie: `node scripts/serve.js 4173` → http://localhost:4173/

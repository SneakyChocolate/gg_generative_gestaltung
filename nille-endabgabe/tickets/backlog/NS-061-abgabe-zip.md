# NS-061 Abgabe-ZIP bauen und fremd testen

Meilenstein: M7 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent + mensch · Abhängig von: NS-054

## Ziel

Eine ZIP < 100 MB, die auf einem fremden Rechner per Doppelklick läuft. Fertig am 07.02.2027, Abgabe 08.02.2027, 10:00.

## Umsetzung

1. `npm run build` → `dist/index.html`.
2. `tools/pack.mjs`: ZIP mit `index.html` (Build), `README.md` (NS-062), optional `video.mp4` (Aufnahme, falls die Szene auf dem Prüf-Rechner nicht läuft), `quellcode/` (`src/`, `tools/`, `package.json`, ohne `node_modules`).
3. Größe prüfen < 100 MB.
4. **Mensch:** ZIP auf einem zweiten Rechner (am besten Windows) entpacken, `index.html` in Chrome, Firefox, Edge öffnen. Ergebnis notieren.

## Fertig, wenn

- [ ] ZIP < 100 MB
- [ ] Auf fremdem Rechner getestet (Rechner, Browser, Ergebnis im Ticket)
- [ ] Abgegeben (Datum, Uhrzeit)

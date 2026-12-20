# NS-024 Abgabe-Build früh testen

Meilenstein: M3 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-022

## Ziel

Sicherheit, dass der aktuelle Stand als einzelne HTML-Datei per Doppelklick läuft, bevor Station 3 Texturen, Modelle und eventuell Worker/WASM bringt.

## Kontext

Die Abgabe ist eine ZIP (max. 100 MB). Der Dozent öffnet sie vermutlich per Doppelklick. Unter `file://` scheitern ES-Module mit getrennten Dateien, `fetch()` lokaler Dateien und normale Worker. Darum `vite-plugin-singlefile` (NS-001). Was später kommt, muss inline gehen:

- Worker: `import SimWorker from './sim.worker.js?worker&inline'`
- WASM: als Base64 einbetten, `WebAssembly.instantiate(bytes)` statt `instantiateStreaming(fetch(...))`
- Bilder/Texturen: als Data-URL (`assetsInlineLimit`) oder prozedural

## Umsetzung

1. `npm run build`, `dist/index.html` per `file://` in Chrome, Firefox und Safari öffnen.
2. Konsole auf Fehler prüfen, 60 s laufen lassen.
3. Dateigröße notieren.
4. Findings und die Regeln oben als Abschnitt „Abgabe-Regeln“ in `CONTEXT.md` ergänzen, falls etwas Neues auftaucht.

## Fertig, wenn

- [ ] Läuft in allen drei Browsern per `file://` ohne Konsolenfehler
- [ ] Größe von `dist/index.html` im Ergebnis

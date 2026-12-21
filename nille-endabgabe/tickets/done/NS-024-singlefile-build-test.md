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

- [x] Läuft in allen drei Browsern per `file://` ohne Konsolenfehler
- [x] Größe von `dist/index.html` im Ergebnis

## Ergebnis

Stand: Commit 72d0460 (Station 1 und 2 echt, Station 3 Platzhalter). Am Code war nichts zu ändern.

**Build:** `npm run build` → `dist/index.html` 495,8 kB (gzip 127,1 kB), 20 Module, ein inline `<script type="module">`, keine externen Verweise außer `href="data:,"` fürs Favicon.

**Geprüft:** je 60 s per `file://`, Konsole auf `error`/`warn`, Seitenfehler und fehlgeschlagene Requests überwacht.

| Browser | Weg | Fehler/Warnungen | Canvas | Frames |
|---|---|---|---|---|
| Chrome 159 | Playwright, System-Chrome mit GPU, `dist/index.html` direkt | 0 | ja, 1200×800 | 131 rAF/s |
| Firefox 162 | normales Firefox, eigenes Temp-Profil | 0 | ja | ~80/s |
| Safari 27.2 | normales Safari über `open -a Safari` | 0 | ja | ~59/s |

Firefox und Safari ließen sich nicht direkt automatisieren (kein geckodriver, in Safari ist „Entfernte Automatisierung erlauben“ aus). Deshalb lief dort eine Kopie des Builds, in die vorne ein Probe-Script eingesetzt war: Es fängt `error`, `unhandledrejection`, `console.error`/`console.warn` ab, zählt Frames und schickt das alle 5 s an einen lokalen Node-Server. Der Bundle-Inhalt ist identisch. Skripte: `/private/tmp/claude-502/s/602680381027/scratchpad/ns024.mjs` und `/private/tmp/claude-502/s/602680381027/scratchpad/ns024-probe.mjs`, Screenshot: `/private/tmp/claude-502/s/602680381027/scratchpad/ns024-chrome.png`.

Safari liefert rAF standardmäßig mit 60 Hz, nicht mit 120 Hz. Das ist kein `file://`-Problem. Für die Präsentation trotzdem Chrome nehmen.

**CONTEXT.md:** neuer Abschnitt „Abgabe-Regeln“ mit den Inline-Regeln für Worker, WASM und Texturen.

**Offen:** Erneut prüfen, sobald Station 3 Texturen/Modelle bringt und falls Worker (NS-025) oder WASM (NS-026) kommen.

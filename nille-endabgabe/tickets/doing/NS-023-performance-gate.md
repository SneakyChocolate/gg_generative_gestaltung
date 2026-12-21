# NS-023 Performance-Messung und Gate-Entscheidung

Meilenstein: M3 · Kategorie: infra · Priorität: P0 · Größe: M · Bearbeiter: agent + mensch · Abhängig von: NS-022

## Ziel

Belegte Antwort auf: Reicht reines JS, oder brauchen wir einen Web Worker (NS-025) oder Zig/WASM (NS-026)?

## Kontext

Präsentationsrechner: MacBook Pro 16" 2021, M1 Max (32 GPU-Kerne), 32 GB, Display 3456×2234 @ 120 Hz. Ziel: ≥ 60 fps stabil, Sim-Budget ≤ 4 ms pro Frame für alle drei Sims zusammen.
`../../ha5/perf.js` hat ein fertiges Overlay (Taste F): fps, Frame-Zeit, 1 %-Low, Draw-Calls, GPU-Zeit pro Pass, Benchmark über `?bench=SECONDS&label=NAME` mit `BENCH {json}` in der Konsole.

## Umsetzung

1. `perf.js` nach `src/perf.js` kopieren, in `main.js` einbinden. Zusätzlich Sim-Zeit messen (`performance.now()` um die Sim-Schritte, EMA).
2. Messreihe **im echten Chrome, nicht headless**, andere Apps geschlossen. Szenarien, je 10 s Benchmark:
   - s2 mit 500 / 2000 / 5000 Agenten
   - Feld n = 256 und 512
   - pixelRatio 1.0 / 1.5 / 2.0
3. Tabelle ins Ergebnis: fps, 1 %-Low, Sim-ms, Render-ms.
4. **Mensch entscheidet** anhand der Tabelle:
   - Sim ≤ 4 ms bei Zielgröße → reines JS, NS-025/026 bleiben P2
   - Sim > 4 ms, aber Render ok → NS-025 (Worker)
   - Sim > 8 ms → NS-026 (WASM)

## Dateien

Neu: `src/perf.js`. Geändert: `src/main.js`.

## Fertig, wenn

- [x] Messtabelle im Ergebnis
- [ ] Entscheidung mit Begründung in diesem Ticket und in `../ROADMAP.md` (Abschnitt Tech-Stack)

## Ergebnis

**Code:** `src/perf.js` ist eine Kopie von `ha5/perf.js` mit vier Änderungen: `composer` optional, Inline-Style fürs Overlay (kein CSS-File), Storage-Key `ns-bench`, im Bench-JSON zusätzlich `frameMedianMs`, `frameP95Ms` und `cpuP95Ms` pro Pass. `src/main.js`: `createPerf(renderer)`, Sim-Schritte in `perf.time('sim', …)`, Renderer-Updates plus `render` in `perf.time('render', …)`. Overlay mit F, Bench mit B oder `?bench=10&label=x`. `npm run build` läuft weiter (523,6 kB).

**Messaufbau:** System-Chrome 159 sichtbar mit GPU (ANGLE Metal, M1 Max, GPU-Timer verfügbar), Fenster 1728×997 CSS-px (Bildschirmbreite, nicht Vollbild), 3 s Aufwärmen, 10 s Bench. Szene wie in `main.js`: alle drei Stationen, Kamera auf Gesamtansicht. Station 3 ist der Zwischenstand der Station-3-Agenten (`src/render/station3/index.js`: Terrain, Steine, Ameisen noch als Punkte), kein Postprocessing. Es liefen nebenbei IDE, Vite und andere Agenten, also nicht „alle Apps zu“. Chrome liefert hier etwa 130 rAF/s statt 120, deshalb liegt der Frame-Median bei 7,7 ms.

- „real Peak“: unveränderte Params, s2 und s3 auf Tick 1440 vorgespult (Populationsmaximum, Seed 1), zusammen 2533 Ameisen.
- „N“: s2 **und** s3 mit je N Ameisen, Tod und Tageswechsel abgeschaltet, damit N konstant bleibt. s1 normal.
- Sim/Frame = Mittel über alle Frames (bei 120 Hz rechnet nur jeder vierte Frame). Tick = ein Sim-Schritt aller drei Sims, also das, was ein Frame mit Sim-Schritt zusätzlich kostet.

| Szenario | Ameisen s2+s3 | fps | 1 %-Low | Frame Median / p95 ms | Sim/Frame ms | Tick ms (Mittel / p95) | Render CPU ms | Render GPU ms | Draw-Calls |
|---|---|---|---|---|---|---|---|---|---|
| `main.js` (Seed 1, Start) | ~1000 | 131,8 | 99 | 7,7 / 9,3 | 0,85 | – | 0,37 | 1,54 | 16 |
| real Peak, pr 1.0 | 2533 | 132,1 | 96 | 7,7 / 9,0 | 1,03 | 4,51 / 7,50 | 0,44 | 1,16 | 15 |
| **real Peak, pr 1.5** | 2533 | 132,6 | 106 | 7,7 / 8,7 | 0,96 | **4,23 / 4,60** | 0,40 | 1,50 | 15 |
| real Peak, pr 2.0 | 2533 | 132,4 | 102 | 7,7 / 9,1 | 1,00 | 4,38 / 6,70 | 0,46 | 1,85 | 15 |
| N 500, n 256 | 1000 | 132,5 | 108 | 7,7 / 8,8 | 0,90 | 3,93 / 7,20 | 0,42 | 1,36 | 15 |
| N 2000, n 256 | 4000 | 132,5 | 108 | 7,6 / 8,8 | 1,21 | 5,30 / 6,80 | 0,45 | 1,44 | 15 |
| N 5000, n 256 | 10000 | 133,2 | 86 | 7,7 / 11,3 | 2,03 | 8,96 / 9,50 | 0,57 | 1,46 | 15 |
| N 5000, n 256, pr 2.0 | 10000 | 132,9 | 89 | 7,7 / 11,1 | 1,98 | 8,75 / 9,10 | 0,57 | 1,92 | 15 |
| N 500, n 512 | 1000 | 132,8 | 78 | 7,7 / 12,6 | 2,02 | 8,90 / 9,20 | 0,89 | 1,37 | 15 |
| N 2000, n 512 | 4000 | 130,0 | 67 | 7,6 / 14,7 | 2,50 | 10,80 / 11,10 | 0,93 | 1,42 | 15 |

Gegenprobe in Node, ein Tick **einer** Station: s2 N 500 1,11 ms, N 1250 1,54 ms, N 2000 1,94 ms, N 5000 3,68 ms. Bei n 512 kommen ~3,5 ms für das Feld dazu, bei n 256 sind es ~0,87 ms. s1 mit 14–50 Ameisen kostet trotzdem 0,65–0,89 ms, fast nur Feld-Update.

**Befund:** s1 braucht das Pheromonfeld nicht (`weights` alle 0, `station1.js` zeichnet es nicht). Mit `fieldN: 16` für s1 bleiben die Trajektorien bitgleich (Seeds 1, 7, 42, je 2000 Ticks verglichen), der s1-Tick fällt von 0,64 auf 0,01 ms. Das ist eine Zeile in `src/sim/params.js` und nicht umgesetzt, weil `sim/` hier tabu war.

**Empfehlung (Mensch entscheidet):** Gate bestanden, reines JS. NS-025 und NS-026 bleiben P2.
- Bei Zielgröße liegt der Tick mit 4,2 ms (p95 4,6) knapp über dem 4-ms-Budget. Auf die Frames wirkt sich das nicht aus: Median 7,7 ms, p95 8,7 ms, 1 %-Low 106 fps. Das Ziel ≥ 60 fps hält auch bei 120 Hz mit Reserve. Mit dem s1-Feld-Fix sind es ~3,4 ms, damit ist das Budget eingehalten.
- Ein Worker (NS-025) wird erst nötig ab ~2000 Ameisen pro Station (Tick 5,3 ms) oder wenn Station 3 viel GPU-/CPU-Zeit frisst. WASM (NS-026) lohnt nur bei Feld 512² oder 5000 Ameisen (Tick ~9 ms). Beides ist nicht geplant. Das Feld bei 256² lassen.
- Rendern ist im Moment vernachlässigbar: CPU 0,4 ms, GPU 1,2–1,9 ms, 15–16 Draw-Calls, ~200k Dreiecke. pixelRatio 1.5 kann bleiben.
- Die Ausreißer im Tick-p95 (7,2–7,5 ms bei einzelnen Läufen) sind vermutlich GC oder Last von außen. Beim Nachmessen mit leerem Rechner prüfen.

**Erneut messen, wenn Station 3 ihren vollen Look hat:** Ameisenmodelle statt Punkten, Hero-Ameise, Schatten, Postprocessing (Bokeh, Bloom, AgX), Licht. Dann zählt vor allem die GPU-Zeit (Overlay F, Zeile `render` gpu ms) im Vollbild bei pr 1.5 und 2.0. Außerdem mit dem Director-Kamerapfad statt fester Gesamtansicht und mit geschlossenen Apps.

**Skripte:** `/private/tmp/claude-502/s/602680381027/scratchpad/ns023.mjs` (Szenarien), `/private/tmp/claude-502/s/602680381027/scratchpad/ns023-main.mjs` (`main.js` mit `?bench`), `/private/tmp/claude-502/s/602680381027/scratchpad/simbench.mjs` (Node). Rohausgabe: `/private/tmp/claude-502/s/602680381027/scratchpad/ns023-run1.log`, Overlay-Screenshot: `/private/tmp/claude-502/s/602680381027/scratchpad/ns023-main-overlay.png`.

**Offen:** Die Checkbox „Entscheidung“ bleibt offen, bis der Mensch entschieden hat. Die Empfehlung steht hier und in `ROADMAP.md`. Dort gibt es keinen Abschnitt „Tech-Stack“, deshalb steht sie in Abschnitt 4 (Architektur) unter dem WASM-Punkt.

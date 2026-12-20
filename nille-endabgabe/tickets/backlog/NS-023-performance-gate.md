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

- [ ] Messtabelle im Ergebnis
- [ ] Entscheidung mit Begründung in diesem Ticket und in `../ROADMAP.md` (Abschnitt Tech-Stack)

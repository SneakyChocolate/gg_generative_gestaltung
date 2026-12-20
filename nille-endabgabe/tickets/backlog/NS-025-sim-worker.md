# NS-025 Sims im Web Worker

Meilenstein: M3 · Kategorie: infra · Priorität: P2 (P0 nur wenn NS-023 es verlangt) · Größe: M · Bearbeiter: agent · Abhängig von: NS-023

## Ziel

Die drei Sims rechnen in einem Worker, der Haupt-Thread nur noch rendert. Ruckler im Rendering durch lange Sim-Schritte verschwinden.

## Kontext

Nur umsetzen, wenn das Gate (NS-023) es verlangt. `SharedArrayBuffer` braucht Cross-Origin-Isolation-Header, die es unter `file://` nicht gibt. Darum Transfer per `postMessage` mit transferierbaren Buffern (Doppelpuffer, Ping-Pong).

## Umsetzung

- `src/sim/sim.worker.js`: hält die Sims, rechnet die Ticks im eigenen festen Takt, schickt pro Tick einen Snapshot: `{ count, x, y, heading, job, carrying, odometer, field, food, nest, clock, statsDelta }` als transferierte Typed Arrays.
- Der Haupt-Thread schickt den Buffer nach dem Lesen zurück (Ping-Pong). So entsteht kein Garbage.
- Import mit `?worker&inline` (siehe NS-024).
- Renderer lesen nur noch Snapshots und haben keine `sim`-Referenz mehr. Die Snapshot-Form entspricht der Sim-API aus CONTEXT.md, damit die Renderer unverändert bleiben.

## Dateien

Neu: `src/sim/sim.worker.js`, `src/simProxy.js`. Geändert: `src/main.js`.

## Fertig, wenn

- [ ] Gleicher Seed → gleiche Bilder wie ohne Worker (Screenshot-Vergleich nach 30 s)
- [ ] Messung wie in NS-023: Haupt-Thread-Zeit sinkt um die Sim-Zeit
- [ ] Build läuft per `file://`

## Quellen

- https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage (Transferables)
- https://vitejs.dev/guide/features.html#web-workers

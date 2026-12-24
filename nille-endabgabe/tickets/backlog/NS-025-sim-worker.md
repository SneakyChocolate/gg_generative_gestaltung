# NS-025 Sims in a Web Worker

> **Parked (24.12.2026).** Measurement in NS-023 recommends plain JS, and with NS-081 one of the two large sims disappears. Only start if NS-054 shows dropped frames caused by the sim.

Milestone: M3 · Category: infra · Priority: P2 (P0 only if NS-023 requires it) · Size: M · Assignee: agent · Depends on: NS-023

## Goal

The three sims compute in a worker; the main thread only renders. Stutters in rendering caused by long sim steps disappear.

## Context

Only implement this if the gate (NS-023) requires it. `SharedArrayBuffer` needs cross-origin isolation headers, which do not exist under `file://`. Therefore transfer via `postMessage` with transferable buffers (double buffer, ping-pong).

## Implementation

- `src/sim/sim.worker.js`: holds the sims, computes the ticks at its own fixed rate, sends one snapshot per tick: `{ count, x, y, heading, job, carrying, odometer, field, food, nest, clock, statsDelta }` as transferred typed arrays.
- The main thread sends the buffer back after reading it (ping-pong). This way no garbage is created.
- Import with `?worker&inline` (see NS-024).
- Renderers only read snapshots and no longer have a `sim` reference. The snapshot shape matches the sim API from CONTEXT.md, so the renderers stay unchanged.

## Files

New: `src/sim/sim.worker.js`, `src/simProxy.js`. Changed: `src/main.js`.

## Done when

- [ ] Same seed → same images as without worker (screenshot comparison after 30 s)
- [ ] Measurement as in NS-023: main-thread time drops by the sim time
- [ ] Build runs via `file://`

## Sources

- https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage (Transferables)
- https://vitejs.dev/guide/features.html#web-workers

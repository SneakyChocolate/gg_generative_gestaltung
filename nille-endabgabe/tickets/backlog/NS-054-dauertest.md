# NS-054 Endurance test, 30 minutes

Milestone: M6 · Category: infra · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-053, NS-052

## Goal

Proof that the scene runs for 30 minutes without a crash, memory leak or fps drop.

## Context

Evaluation criterion "working solution". At a presentation or exhibition the scene runs for a long time in one go. The statistics arrays grow (NS-015). Geometries must be released on restart (NS-053).

## Implementation

- `?soak` in `main.js`: attaches `window.__soak = { renderer, sims }`.
- `tools/soak.mjs <minuten>`: Playwright with system Chrome (like NS-010, but **with GPU**, `headless: false`), log every 10 s: fps (rAF counter), `renderer.info.memory.geometries`, `.textures`, `performance.memory.usedJSHeapSize`, population per sim. CSV to `videos/soak.csv`.
- Evaluation at the end: increase in geometries/textures = error, heap growth > 20 % between minute 5 and 30 = suspicious.

## Done when

- [ ] 30-min run on the presentation laptop, CSV and summary in the result
- [ ] No leaks, fps minimum ≥ 50

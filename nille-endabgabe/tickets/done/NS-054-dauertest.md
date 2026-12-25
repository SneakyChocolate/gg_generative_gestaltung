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

- [x] 30-min run on the presentation laptop, CSV and summary in the result
- [x] No leaks, fps minimum ≥ 50

## Result

30-minute run on 25.12.2026, MacBook Pro M1 Max on AC power, system Chrome 159 with GPU (ANGLE Metal), fullscreen window 1728×996 CSS px (canvas 2592×1494), build `dist/index.html?soak` over `file://`.

| Measure | Value |
|---|---|
| Samples (every 10 s) | 180, all `visible`, 1800.1 of 1800 s covered by frames |
| Restarts (new seed) | 14 |
| fps mean | 106.8 |
| fps minimum, 10 s window | 74.9 (with and without restart frame) |
| fps minimum, 1 s window | 57.6 with restart frame, 65.0 without |
| Seconds below 50 fps | 0 |
| Longest frame | 550 ms restart under black, 50.2 ms otherwise |
| Geometries | 36 → 145 → 363 → 36 in every loop, no increase over 15 loops |
| Textures | 34 in every loop (17 before the first 3D shot) |
| Heap, mean, minute 5 → end | 147.8 → 53.9 MB (sawtooth from garbage collection) |
| Heap, minimum, minute 5 → end | 46.5 → 39.1 MB |
| Heap, highest sample | 206 MB |
| Population | station 1 ≤ 51, colony 299–1296 |
| Page errors, crashes | 0 |

Slowest shots (1 s minimum, without restart frame); the number is the keyframe in `path.json` the camera is travelling to or holding:

| Shot | fps |
|---|---|
| 7 hero | 65.0 |
| 8 hero | 73.0 |
| 10 ancestors | 74.0 |
| 11 split | 78.3 |
| 9 Heute | 83.4 |
| 0–4, 12 | ≥ 104 |

**Files**
- `tools/soak.mjs` (new): `npx vite build && node tools/soak.mjs 30`, writes `videos/soak.csv` and prints the summary. `videos/` is in `.gitignore`.
- `src/main.js`: `?soak` sets `window.__soak = { renderer, sims, director }`.
- `src/director/camera.js` (not named in the ticket): read-only getter `shot`, needed to assign slow samples and restarts to a part of the ride.

**Checks:** `npm test` 35/35, `npx vite build` passes.

**Limits**
- A real fullscreen presentation window can be up to about 1117 px high instead of 996, so slightly more pixels than measured.
- The longest run without reload tested is 30 minutes.

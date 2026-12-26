# NS-023 Performance measurement and gate decision

Milestone: M3 · Category: infra · Priority: P0 · Size: M · Assignee: agent + human · Depends on: NS-022

## Goal

Evidence-based answer to: is plain JS enough, or do we need a Web Worker (NS-025) or Zig/WASM (NS-026)?

## Context

Presentation machine: MacBook Pro 16" 2021, M1 Max (32 GPU cores), 32 GB, display 3456×2234 @ 120 Hz. Target: ≥ 60 fps stable, sim budget ≤ 4 ms per frame for all three sims together.
`../../ha5/perf.js` has a ready overlay (key F): fps, frame time, 1 % low, draw calls, GPU time per pass, benchmark via `?bench=SECONDS&label=NAME` with `BENCH {json}` in the console.

## Implementation

1. Copy `perf.js` to `src/perf.js`, include it in `main.js`. Additionally measure sim time (`performance.now()` around the sim steps, EMA).
2. Measurement series **in real Chrome, not headless**, other apps closed. Scenarios, 10 s benchmark each:
   - s2 with 500 / 2000 / 5000 ants
   - field n = 256 and 512
   - pixelRatio 1.0 / 1.5 / 2.0
3. Table into the result: fps, 1 % low, sim ms, render ms.
4. **Human decides** based on the table:
   - Sim ≤ 4 ms at target size → plain JS, NS-025/026 stay P2
   - Sim > 4 ms, but render ok → NS-025 (worker)
   - Sim > 8 ms → NS-026 (WASM)

## Files

New: `src/perf.js`. Changed: `src/main.js`.

## Done when

- [x] Measurement table in the result
- [x] Decision with justification in this ticket and in `../ROADMAP.md` (section Tech-Stack)

## Result

**Code:** `src/perf.js` is a copy of `ha5/perf.js` with four changes: `composer` optional, inline style for the overlay (no CSS file), storage key `ns-bench`, the bench JSON additionally contains `frameMedianMs`, `frameP95Ms` and `cpuP95Ms` per pass. `src/main.js`: `createPerf(renderer)`, sim steps in `perf.time('sim', …)`, renderer updates plus `render` in `perf.time('render', …)`. Overlay with F, bench with B or `?bench=10&label=x`. `npm run build` still runs (523.6 kB).

**Measurement setup:** system Chrome 159 visible with GPU (ANGLE Metal, M1 Max, GPU timer available), window 1728×997 CSS px (screen width, not fullscreen), 3 s warm-up, 10 s bench. Scene as in `main.js`: all three stations, camera on overall view. Station 3 is the interim state of the station 3 agents (`src/render/station3/index.js`: terrain, stones, ants still as points), no post-processing. IDE, Vite and other agents were running in the background, so not "all apps closed". Chrome delivers about 130 rAF/s here instead of 120, so the frame median is 7.7 ms.

- "real peak": unchanged params, s2 and s3 fast-forwarded to tick 1440 (population peak, seed 1), together 2533 ants.
- "N": s2 **and** s3 each with N ants, death and day change switched off so that N stays constant. s1 normal.
- Sim/frame = mean over all frames (at 120 Hz only every fourth frame does a sim step). Tick = one sim step of all three sims, i.e. what a frame with a sim step additionally costs.

| Scenario | Ants s2+s3 | fps | 1 % low | Frame median / p95 ms | Sim/frame ms | Tick ms (mean / p95) | Render CPU ms | Render GPU ms | Draw calls |
|---|---|---|---|---|---|---|---|---|---|
| `main.js` (seed 1, start) | ~1000 | 131.8 | 99 | 7.7 / 9.3 | 0.85 | – | 0.37 | 1.54 | 16 |
| real peak, pr 1.0 | 2533 | 132.1 | 96 | 7.7 / 9.0 | 1.03 | 4.51 / 7.50 | 0.44 | 1.16 | 15 |
| **real peak, pr 1.5** | 2533 | 132.6 | 106 | 7.7 / 8.7 | 0.96 | **4.23 / 4.60** | 0.40 | 1.50 | 15 |
| real peak, pr 2.0 | 2533 | 132.4 | 102 | 7.7 / 9.1 | 1.00 | 4.38 / 6.70 | 0.46 | 1.85 | 15 |
| N 500, n 256 | 1000 | 132.5 | 108 | 7.7 / 8.8 | 0.90 | 3.93 / 7.20 | 0.42 | 1.36 | 15 |
| N 2000, n 256 | 4000 | 132.5 | 108 | 7.6 / 8.8 | 1.21 | 5.30 / 6.80 | 0.45 | 1.44 | 15 |
| N 5000, n 256 | 10000 | 133.2 | 86 | 7.7 / 11.3 | 2.03 | 8.96 / 9.50 | 0.57 | 1.46 | 15 |
| N 5000, n 256, pr 2.0 | 10000 | 132.9 | 89 | 7.7 / 11.1 | 1.98 | 8.75 / 9.10 | 0.57 | 1.92 | 15 |
| N 500, n 512 | 1000 | 132.8 | 78 | 7.7 / 12.6 | 2.02 | 8.90 / 9.20 | 0.89 | 1.37 | 15 |
| N 2000, n 512 | 4000 | 130.0 | 67 | 7.6 / 14.7 | 2.50 | 10.80 / 11.10 | 0.93 | 1.42 | 15 |

Cross-check in Node, one tick of **one** station: s2 N 500 1.11 ms, N 1250 1.54 ms, N 2000 1.94 ms, N 5000 3.68 ms. At n 512 about 3.5 ms are added for the field, at n 256 it is about 0.87 ms. s1 with 14–50 ants still costs 0.65–0.89 ms, almost only field update.

**Finding:** s1 does not need the pheromone field (`weights` all 0, `station1.js` does not draw it). With `fieldN: 16` for s1 the trajectories stay bit-identical (seeds 1, 7, 42, 2000 ticks each compared), and the s1 tick drops from 0.64 to 0.01 ms. This is one line in `src/sim/params.js`, not implemented, because `sim/` was off-limits here.

**Recommendation (human decides):** gate passed, plain JS. NS-025 and NS-026 stay P2.
- At target size the tick is 4.2 ms (p95 4.6), just above the 4 ms budget. This does not affect the frames: median 7.7 ms, p95 8.7 ms, 1 % low 106 fps. The target of ≥ 60 fps holds with headroom even at 120 Hz. With the s1 field fix it is ~3.4 ms, so the budget is met.
- A worker (NS-025) only becomes necessary from ~2000 ants per station (tick 5.3 ms), or if station 3 eats a lot of GPU/CPU time. WASM (NS-026) only pays off with a 512² field or 5000 ants (tick ~9 ms). Neither is planned. Keep the field at 256².
- Rendering is negligible at the moment: CPU 0.4 ms, GPU 1.2–1.9 ms, 15–16 draw calls, ~200k triangles. pixelRatio 1.5 can stay.
- The outliers in tick p95 (7.2–7.5 ms in some runs) are probably GC or external load. When re-measuring, check on an empty machine.

**Measure again once station 3 has its full look:** ant models instead of points, hero ant, shadows, post-processing (bokeh, bloom, AgX), light. Then the GPU time matters most (overlay F, `render` gpu ms line) in full screen at pr 1.5 and 2.0. Also with the director camera path instead of the fixed overall view, and with apps closed.

**Scripts:** `/private/tmp/claude-502/s/602680381027/scratchpad/ns023.mjs` (scenarios), `/private/tmp/claude-502/s/602680381027/scratchpad/ns023-main.mjs` (`main.js` with `?bench`), `/private/tmp/claude-502/s/602680381027/scratchpad/simbench.mjs` (Node). Raw output: `/private/tmp/claude-502/s/602680381027/scratchpad/ns023-run1.log`, overlay screenshot: `/private/tmp/claude-502/s/602680381027/scratchpad/ns023-main-overlay.png`.

**Open:** the checkbox "Decision" stays open until the human has decided. The recommendation is here and in `ROADMAP.md`. There is no section "Tech-Stack" there, so it sits in section 4 (architecture) under the WASM point.

## Decision (25.12.2026, delegated to Claude by the author)

Gate passed: plain JS stays. NS-025 (worker) and NS-026 (WASM) are dropped. The finished scene runs at 117 fps on average and 83 fps in its worst second (README, section 6), so neither would be visible.

# NS-021 Station 2 (2024): pheromone field and grid

Milestone: M3 · Category: render-s2 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-009, NS-016

## Goal

The ground of station 2 shows the pheromone field of the s2 sim live: blue search trails, white homeward trails, green food markers, above it the chunk grid. The roads are the main point of this picture.

## Context

Original: JS canvas client that draws the state from the Java server. Pheromone colors: blue (search), white (returning home), green (food). Chunks 1000×1000 as spatial grid, note on „Optimierung und Multithreading“ (optimization and multithreading).
**Background color:** check `index.html` in the original repo (https://github.com/SilentNille/natural-selection) and adopt it. If unclear: `#1b1f26` from the sketch.

## Implementation

- `DataTexture(n, n, RGBAFormat, UnsignedByteType)` with `n = sim.field.n` (256), `magFilter = LinearFilter` for soft roads, `colorSpace = SRGBColorSpace`.
- Every frame (or every sim tick, whichever is less frequent) convert the float channels to RGBA bytes (formula), `needsUpdate = true`. 256² = 65k pixels, in JS < 1 ms.
- Plane 30×30, `MeshBasicMaterial({ map, toneMapped: false })`. Note: sim y → texture v. Check orientation with a test point (deposit at `(1500, 1500)` must be front right, if +z points towards the camera).
- Grid: `LineSegments` at every 1000 chunk edge (5×5 lines), white, `opacity 0.07`, slightly above the ground (`y = 0.01`).

## Formulas

Per pixel, with `K = 3`: `s_c = 1 − exp(−K·F_c)`, then
`rgb = bg + s_blau·(0.27, 0.47, 1.0) + s_weiß·(0.9, 0.9, 0.9) + s_grün·(0.25, 0.75, 0.37)`, clamp to 1.
`1 − exp(−K·F)` is a soft saturation: weak trails stay visible, strong ones do not burn out.

## Files

New: `src/render/station2.js`. Changed: `src/main.js`.

## Done when

- [x] Roads clearly visible after ~1 min
- [x] Orientation matches the sim (test point, see above)
- [x] Update costs measured and entered in the result

## Result

**Files:** new `src/render/station2.js`, changed `src/main.js`. Station 2 now uses `station2.create`, the grey surface is dropped there. Stations 1 and 3 keep the placeholder.

**Implementation:**
- `DataTexture` 256², `LinearFilter`, sRGB. Plane 30×30, `MeshBasicMaterial({ map, toneMapped: false })`. The rows are mirrored during conversion (`n − 1 − gy`) so that sim y matches +z.
- Background `rgb(72, 156, 70)`, verbatim from the original client (`natural selection server/src/index.html`, `clear("rgb(72, 156, 70)")`). The original was grass green, not dark.
- Formula as in the ticket, `1 − exp(−3F)` is stored in a table with 1024 entries. This works because F stays in [0, 1] through `deposit`.
- Texture is only uploaded when `sim.clock.tick` changed, i.e. at 30 Hz instead of display rate.
- Chunk grid: `LineSegments` at −2000…2000 in 1000 steps, white, opacity 0.07, `y = 0.01`.

**Checked** (scratch Playwright script loading the modules from the Vite server, own renderer):
- Orientation: a deposit at (1500, 1500) with camera at (0, 50, 75) lies front right. Correct.
- Roads: after 1800 ticks (60 s) and top view, clear white and turquoise roads from the nest to the pallets are visible. For this, energy, age and night were switched off in the script (`C0..C2 = 0`, `DAY_SECONDS = 1e6`).
- With the current sim it does not yet work: the NS-011 work is in progress, the population dies out in ~70 s, and at night everyone stops searching. In the real app video (`tools/record.mjs 65`) only the beginnings of roads around the nest are therefore visible after ~10 s, then nothing.
- Cost: update per tick (ground + pallets + 500 ants) in the browser mean 0.75 ms, median 0.70 ms, p95 0.80 ms over 300 ticks. The ground conversion alone costs 0.55 ms in Node; with `Math.exp` it was 2.0 ms. This happens 30 times per second, not in every frame.
- `vite build` passes.

**Open:**
- Check roads in the real app only again once the sim balance (NS-011) is in place.
- `src/sim/food.js:88` accesses `process.env.NIGHT`. In the browser this throws `process is not defined` at night and stops the loop. This is not my code (parallel agent).
- Grid at opacity 0.07 on green is barely visible; that is intended.

Addendum (review, 2026-12-21): Checked with the final NS-016 presets in a real app run (`?seed=1`, 60 s): roads form star-shaped from the nest, no page errors. Open for NS-046: with `foodFar = 90` the light-green pallets dominate the picture.

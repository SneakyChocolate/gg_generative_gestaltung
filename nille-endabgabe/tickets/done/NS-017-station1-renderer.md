# NS-017 Station 1 (2022): circles only

Milestone: M2 · Category: render-s1 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-009, NS-016

## Goal

Station 1 looks like the first JS version from 2022: flat, circles, green. Drawn from the real sim instance `s1`.

## Context

No code, no screenshots from 2022 preserved. Rebuilt from description (concept, station 1):

- Background green, over it a very subtle grid in a slightly darker green
- Nest: circle with edge in the middle (earlier a smiley, deliberately left out)
- Stants: circles with edge, ~50
- Pheromones: transparent circles that get smaller and more transparent over time
- No light, no effect. Optionally a stutter, quoting the lag of the time

First approximation exists in `../demo.html` (`drawS1`). Colors there are a good starting point.

## Implementation

- Canvas 2D 1024×1024 → `CanvasTexture` on plane 30×30, `MeshBasicMaterial({ toneMapped: false })`.
- Pheromone circles are **display only**: the renderer stores the agent positions every 0.25 s as circles with `life = 1`, which fade to 0 in ~3 s (radius `3 + life·9` px, alpha `life·0.35`). The sim grid is not drawn here, because 2022 looked like that.
- Texture update only every 3 frames (~40 fps at 120 Hz) as a light stutter. Value `JITTER_EVERY` at the top of the file.
- Do not interpolate positions between two sim ticks (intentional, quote).

## Files

New: `src/render/station1.js`. Changed: `src/main.js`.

## Done when

- [x] Station 1 shows nest, pallets, circles, fading pheromone circles
- [x] Population typically dies out, then restart of the s1 sim after 3 s (station 1 only)
- [x] Screenshot in the result, comparison with `../demo.html`

## Result

**Files:** new `src/render/station1.js`, changed `src/main.js` (station 1 uses `station1.create` instead of the placeholder and grey surface; `restartExtinctStation1()` re-creates the s1 sim 3 s sim time (90 ticks) after extinction with `seed + 1`, `seed + 2` … ).

**Implementation:** Canvas 1024×1024 → `CanvasTexture` on a plane 30×30, `MeshBasicMaterial({ toneMapped: false })`. Drawn are: green ground with subtle grid (64 px), pallets (radius by remaining amount), the nest with edge, the pheromone circles and the ants as white circles with dark edge. The colors come from `drawS1` in `demo.html`. The pheromone circles are pure display: every 0.25 s of sim time each agent position is stored, after 3 s it disappears. Drawn only every 3rd frame (`JITTER_EVERY = 3`), without interpolation. A reset of the sim is detected by the renderer by a new `sim.agents` object, and then clears the pheromone circles.

**Checked:**

- Own Playwright script with station 1 alone, s1 seed 1 (close-up and top view): nest, 31 pallets, ants and blue, fading circles are visible. After extinction only nest and pallets remain. No errors.
- Real page `?seed=1`, camera set to station 1 via Shift-drag and mouse wheel, screenshot every ~6 s over 99 s: at 41 s 1 ant still alive. At 47 s a new population with new pallet distribution and empty charts. Then it dies out again. `tools/record.mjs 15` ran without console errors.
- Cost (Chrome headless, ANGLE Metal, M1 Max, median with forced GPU sync): rendering alone 0.5 ms, rendering with redraw and upload of the 1024 texture 1.2–1.3 ms. The redraw therefore costs about 0.7 ms, and only in every 3rd frame. Mipmaps on or off makes no measurable difference. Draw calls of station 1 including charts: constant 4.

**Screenshot:** [img/NS-017-station1.png](../img/NS-017-station1.png)

**Comparison with `demo.html`:** Ground, grid, pallet, nest, pheromone and ant colors as well as the style (circles with edge) are the same. Differences: the data come from the real s1 sim (31 pallets instead of 5, nest size from `nest.radius`, no world without edge). The pheromone circles arise regularly every 0.25 s instead of randomly.

**Deviation:** The pixel sizes in the ticket (pheromone radius `3 + life·9`) come from the 512 canvas of the demo. At 1024 px I doubled them (`6 + life·18`, ant 10 px, pallet 18 px) to keep the proportions of the demo. The restart is in `main.js` so that the renderer only reads the sim.

**Observation on sim (not touched):** s1 dies out at seeds 1–3 on days 7–8 (seed 1 currently: 50, 49, 35, 15, 8, 2, 0). There are hardly any births, and most ants stay at the nest. While I was working, NS-016 changed `params.js` (11:04), so the numbers shifted between two runs.

**Open:** Whether the pixel sizes stay is for the review to decide. The subtitle „2022 · JavaScript · 50 Entities“ is not part of this ticket.

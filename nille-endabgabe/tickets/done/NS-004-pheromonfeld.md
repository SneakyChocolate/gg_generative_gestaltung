# NS-004 Pheromone field as grid

Milestone: M1 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-003

## Goal

A field with three channels into which agents deposit pheromone, which evaporates, slightly diffuses, and can be read at any world position.

## Context

In the original (Java), pheromones were individual circle objects with a lifetime of ~10 s. If an ant passed a similar one, it reinforced it (+0.1 intensity, +10 s) instead of laying a new one. This is how roads formed. A grid reproduces exactly that (depositing on existing pheromone = reinforcement) and costs a constant amount, regardless of how many agents there are.
Channels: `0 blau` = laid while searching (points to the nest), `1 weiß` = laid while carrying food home (points to the food), `2 grün` = food marker.
The field stays on the CPU, because the agents read it every tick. GPU readback would be more expensive. For display it is later uploaded as a texture (NS-021).

## Implementation

- `field.js`: `createField(n, worldSize)` → `{ n, data: Float32Array(n*n*3) }`, index `(gy·n + gx)·3 + c`.
- `deposit(field, x, y, c, amount)`: nearest cell, add saturating (see Formulas).
- `sample(field, x, y, c)`: bilinearly interpolated, outside = 0.
- `sampleWeighted(field, x, y, w0, w1, w2)`: sum of the three channels with weights, in one pass.
- `updateField(field, dt, params)`: first diffusion, then evaporation, all three channels. Diffusion as a separable 3-wide box filter (horizontal, then vertical) into a reused scratch buffer. No `new` per tick.
- Params: `tau = [4, 4, 8]` seconds, `diffuse = 0.3`, `depositMax = 1`.

## Formulas

- World → grid: `gx = (x / W + 0.5) · n - 0.5`, analogous for `gy`.
- Saturating reinforcement: `F ← F + a·(1 − F)`. Many ants on the same trail approach 1, without a clamp edge.
- Evaporation: `F ← F · exp(−dt / τ)`. With `τ = 4 s`, 8 % remain after 10 s, which matches the original.
- Diffusion: `F ← F + D·dt·(blur3x3(F) − F)` with `D = diffuse`.

## Files

New: `src/sim/field.js`, `src/sim/field.test.js`. Changed: `src/sim/sim.js` (create field, `updateField` in `step`), `src/sim/params.js`.

## Done when

- [x] Test: deposit in the middle, `sample` at the same spot > 0, far away = 0
- [x] Test: after `τ` seconds without deposit the value has fallen to ≈ 1/e (tolerance 5 %, diffusion set to 0 for this)
- [x] Test: diffusion preserves the sum (without evaporation, edge excluded) to within 1 %
- [x] `updateField` at n = 256 under 2 ms in Node (measure once, put the number in the result)

## Sources

- Jones 2010, *Characteristics of pattern formation and evolution in approximations of Physarum transport networks*, Artificial Life 16(2). Section on the trail-map update (Deposit, Diffuse, Decay)
- Original rules: `../ressources/konzept.md`, section "The original"

## Result

Files:

- new `src/sim/field.js`: `createField(n, worldSize)` → `{ n, worldSize, data, scratch }`, `deposit` (nearest cell, `F += a·(1 − F)`), `sample` (bilinear, outside 0), `sampleWeighted` (three channels in one pass, `sample` uses it with unit weights), `updateField` (per channel a 3-wide box horizontally into `scratch`, then vertically; diffusion and evaporation in the same vertical pass). No `new` per tick.
- new `src/sim/field.test.js`: the three required tests.
- changed `src/sim/params.js`: `tau: [4, 4, 8]`, `diffuse: 0.3`.
- changed `src/sim/sim.js`: `SIM_HZ = 30` (exported), `sim.field` is created in `reset`, `step` calls `updateField(sim.field, 1/30, params)`.

Checked:

- `npm test` → `tests 9, pass 9, fail 0`.
- Measurement (script in scratchpad, 1000 calls after 200 warm-up ticks, Node 26): `updateField n=256: 0.875 ms`.
- `grep -rn "three\|Math.random" src/sim` → no hits.

Deviations / open:

- `depositMax` did not become a param: the formula `F + a·(1 − F)` saturates at 1 by itself, a second value would have controlled nothing.
- Edge: cells outside the grid count as 0 in the blur, so pheromone drains off at the edge (the test excludes the edge, as required).
- The field object additionally carries `worldSize` and `scratch`. For renderers only `data` matters.

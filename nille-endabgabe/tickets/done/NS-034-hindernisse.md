# NS-034 Obstacles in the sim

Milestone: M4 · Category: sim · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-033

## Goal

Ants in station 3 walk around stones instead of through them.

## Context

Only s3 has obstacles (`params.obstacles`, default `[]`). The sim stays 2D. Stones are circles in sim coordinates, supplied by NS-033 when the station is built.

## Implementation

In `moveAgents`, after the forward step: for each obstacle with `d < r + MARGIN`:

- Push the position back onto the circle edge at `r + MARGIN`.
- Set the heading to the tangent, namely the direction closer to the old heading (formula).
Brute force over all obstacles (≤ 20) is enough. No spatial hash.
`MARGIN = 10`.

## Formulas

Normal `nθ = atan2(y − oy, x − ox)`. Tangents `nθ ± π/2`. Choose the one with the smaller `|atan2(sin(t − h), cos(t − h))|`.

## Files

Changed: `src/sim/movement.js`, `src/sim/movement.test.js`, `src/sim/params.js`.

## Done when

- [x] Test: 10,000 ticks, no agent ever inside an obstacle
- [x] Test: an agent running head-on into an obstacle gets out behind it again (not stuck)
- [x] Determinism test (NS-007) stays green

## Result

**Files:** `src/sim/movement.js` (repulsion + tangent, `OBSTACLE_MARGIN = 10`), `src/sim/params.js` (`obstacles: []` in `shared`), `src/sim/movement.test.js` (two tests). In addition, as left open in NS-033: `src/sim/food.js` (`farPosition` only places pallets at distance `r + 30` from each stone, where 30 = contact distance = pallet radius in the renderer) and `src/main.js` (3 lines: `sim.params.obstacles = station3Renderer.obstacles` after `station3.create`).

**Why it is wired this way:** `reset()` rebuilds agents, field and food, but not `params`. If the stones hang on `sim.params`, they survive every reset without extra code. This modifies the `PARAMS.s3` object itself. That is harmless, because there is only one s3 sim.

**Checked:**
- `npm test`: 32/32 green, including the two new tests (10,000 ticks with 8 stones in a ring around the nest: 0 agents in a stone, > 1000 contacts at the edge; agent head-on into a stone with the target behind it: never inside, exits with `x > 400` at the back) and the determinism test.
- State hash (agents + field + food, 3000 ticks) for s1/s2/s3, seeds 1 and 2, before and after the change: identical. Without stones nothing changes, including the rng sequence.
- Real stones from `createScatter` (Node), 9000 ticks: agent ticks inside a stone, seed 1: 59,042 without → **0** with stones; seed 2: 23,881 → **0**. Regrown pallets inside a stone: 1 without the check (seed 2), 0 with it.
- Cost: `moveAgents` with 1137 agents and 8 stones 0.375 → 0.407 ms, so **+0.03 ms per tick** (a full s3 tick ≈ 1.1 ms).
- App (`?seed=1`): `PARAMS.s3.obstacles` has 8 entries, no errors.
- Image: `img/NS-034-vorher-nachher.png`. Top view of the most-crossed stone (seed 1), red lines = paths of the last 400 ticks after 60 s, yellow = collision circle. Left without obstacles the paths cross the stone; right they go around the outside.

**Open:**
- The visible stone is smaller than the collision circle (it sits `0.3·r` deep in the ground). The ants therefore walk around the rock with a visible gap. If this bothers you: scale the radius to the base area in `scatter.js` (NS-033 side).
- `tools/run.mjs --station s3` runs without stones, because the stones only come into existence in the renderer.

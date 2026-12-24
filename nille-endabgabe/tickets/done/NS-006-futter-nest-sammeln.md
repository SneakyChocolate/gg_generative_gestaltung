# NS-006 Nest, food and carrying states

Milestone: M1 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-005 · ⚠ NS-105

## Goal

Ants search for food, carry it home, lay the right pheromones along the way, and roads form between the nest and food sources on their own.

## Context

Rules from the original: searching ants follow green, then white. Saturated ants follow blue or walk straight to the nest. Food sources (pallets) with 20 units each: 1 near the nest, many scattered far away.
So that a trail has a **direction**, the deposit strength falls with the time since the last source (nest or food). Blue is then strong near the nest and points home, white is strong near the food and points to the food. This is the trick from Lague's Ant Simulation.

## Implementation

`food.js`:

- `createFood(rng, params)`: 1 pallet at distance 600 from the nest, `params.foodFar` (s2: 30) uniformly distributed with distance > 900 from the nest. `amount = 20`.
- `forage(sim, dt)` per agent:
  - `tSinceSource += dt`
  - **Searching** (`carrying = 0`): weights `[0, 1, 2]`. Food in `gSight` → target = food. On contact (`d < 30`): `amount -= 1`, agent eats immediately (`energy += FOOD_ENERGY`, comes with NS-011). Porters: `carrying = 1`, `heading += π`. Scouts (job 1, 2): lay a green burst (`a = 1`), keep searching. `tSinceSource = 0`.
  - **Carrying**: weights `[1, 0, 0]`. Nest in `gSight` → target = nest. In the nest (`d < radius`): `nest.stock += 1`, `carrying = 0`, `heading += π`, `tSinceSource = 0`.
  - Deposit every tick: searching → channel 0, carrying → channel 1, strength see Formulas.
- Empty pallets stay empty for now (regrowth: NS-014).

Vision scout (job 1): `sight ×1.5`. Speed scout: speed in NS-005.

## Formulas

Deposit strength: `a = A0 · dt · exp(−tSinceSource / τ_src)`, with `A0 = 3`, `τ_src = 20 s`.

## Open decision (NS-105)

Do scouts also carry food, or only porters (as in the original)? Default here: **only porters carry**, scouts mark green.

Status 2026-12-20: NS-105 still open, started with the default. Implement so that a switch needs only one param (e.g. `PARAMS.scoutsCarry = false`).

## Files

New: `src/sim/food.js`, `src/sim/food.test.js`. Changed: `src/sim/sim.js`, `src/sim/params.js`.

## Done when

- [x] Test: after 60 s sim time (s2, seed 1) `nest.stock > 0`
- [x] Test: mean of the white channel along the line nest → nearest pallet is ≥ 3× higher than on an equally long line in an empty direction
- [x] Visible in the debug viewer (NS-008): roads form within ~1 min

## Sources

- Deneubourg, Aron, Goss, Pasteels 1990, *The self-organizing exploratory pattern of the Argentine ant*, Journal of Insect Behavior 3(2)
- Sebastian Lague, *Coding Adventure: Ant and Slime Simulations* (2021)
- Dorigo & Stützle 2004, *Ant Colony Optimization*, ch. 1

## Result

Files:

- new `src/sim/food.js`: `createFood(rng, params, nest)` (1 pallet at distance 600, `foodFar` pallets uniformly distributed in the world with distance > 900, 20 units each) and `forage(sim, dt)` with the states from the ticket. Target (food or nest in sight) is written to `sim.target`, which `moveAgents` from NS-005 reads. Channel weights per state have been in `params.weights` since NS-005.
- new `src/sim/food.test.js`: the two required tests (one shared 60-s run s2, seed 1) and a test for the `scoutsCarry` switch.
- changed `src/sim/params.js`: `visionScoutBoost 1.5`, `A0 3`, `tauSrc 20`, `foodFar 30`, `scoutsCarry false`, `scoutRest 30`.
- changed `src/sim/sim.js`: `sim.food` in `reset`, `step` = `forage` → `moveAgents` → `updateField` → clock.

NS-105 (provisional): only porters carry, scouts mark green. Switch with `params.scoutsCarry = true`, then scouts behave like porters at food.

Checked:

- `npm test` → `tests 16, pass 16, fail 0`.
- s2, seed 1: `nest.stock` after 60 s = 102.
- White channel: mean over 60 measurements (every sim second) along nest → nearest pallet that still has food, divided by the same on an equally long line in the direction with the largest angular distance to all pallets: seed 1 → 11.6 (seeds 2–5: 6.5, 9.5, 7.6, 3.2).
- Visual check without debug viewer (field rendered as PNG, `/private/tmp/claude-502/s/602680381027/scratchpad/default-20s.png` and `default-60s.png`, temporary): after 20 s white roads run from several pallets to the nest; after 60 s a branched blue network stands between nest and pallets.

Deviations / open:

- **New param `scoutRest = 30` s:** a scout ignores food until `tSinceSource > scoutRest`. Without this rest period a scout stays in the pallet, keeps seeing it as target and eats one unit every tick. Measured with `scoutRest = 0`: all pallets empty after a few seconds, `nest.stock = 0` after 60 s. If NS-011 adds hunger, this can be replaced by "eats only when not full".
- `createFood` additionally gets `nest` (ticket: `createFood(rng, params)`), so that distances refer to the nest instead of a fixed origin.
- "Nearest pallet" in the test = nearest pallet that still has food, re-determined every second. Reason: with the ticket values the nearby pallet (20 units) is empty after 5–6 s (seeds 1–5), after that there is no road to it any more.
- Food is scarce: after ~140 s all 620 units are gone, about two thirds of which scouts ate. After 300 s, 34–58 porters still carry food and do not find their way home (blue evaporates with τ = 4 s before they return from 1000+ distance). I did not change ticket numbers, because roads form and both tests clearly pass. This belongs to NS-014 (regrowth) and NS-016 (balancing).
- `energy += FOOD_ENERGY` is still missing, comes with NS-011.
- Point 3 (debug viewer) remains open, NS-008 does not exist yet.

Addendum (NS-008): In the debug viewer (s2, seed 1, real time) white roads from the nest to several pallets stand after ~17 s, and after 60 s a branched network (`tickets/img/NS-008-60s.png`). Point 3 is thereby fulfilled.

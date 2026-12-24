# NS-014 Food regrows

Milestone: M2 · Category: sim · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-006

## Goal

Empty food sources reappear after a while at a new location. Roads die out and form anew, the world stays in motion.

## Context

Without regrowth, after a few minutes everything is eaten and every run ends the same way (all dead). With regrowth at **new** locations one sees over time how roads disappear (evaporation) and new ones form. Good for the final image (NS-051).

## Implementation

- In `food.js`: pallet with `amount = 0` gets `respawnAt = time + rng.range(RESPAWN_MIN, RESPAWN_MAX)`.
- When the time is reached: new position (same rule as in `createFood`, distance > 900 to the nest), `amount = 20`.
- The near pallet (distance 600) regrows at the same location.
- Params: `RESPAWN_MIN = 20`, `RESPAWN_MAX = 60` seconds.

## Files

Changed: `src/sim/food.js`, `src/sim/food.test.js`, `src/sim/params.js`.

## Done when

- [x] Test: empty pallet is full again after `RESPAWN_MAX` seconds, at a different position
- [x] Debug viewer: after ~3 min different roads are visible than after 1 min (two screenshots into the result)

## Result

Files:

- changed `src/sim/food.js`: `farPosition` (the rule from `createFood`: uniformly distributed in the world, distance > 900 to the nest), `regrowFood(sim, time)`. An empty pallet gets `respawnAt = time + rng.range(RESPAWN_MIN, RESPAWN_MAX)`, then `amount = palletAmount`, far pallets at a new position, the near pallet (index 0) at the same location. Called at the start of `forage`, so the step order in `sim.js` does not change. Every pallet now has the field `respawnAt` (`null` while it has food).
- changed `src/sim/params.js`: `palletAmount 20` (previously constant `PALLET_AMOUNT` in `food.js`, now a param so that NS-016 can set it), `RESPAWN_MIN 20`, `RESPAWN_MAX 60`.
- changed `src/sim/food.test.js`: new test; the scout test expects `palletAmount − 1` instead of a fixed 19.
- changed `src/sim/life.test.js`: the test runs now set the pallet size via `palletAmount` instead of by hand.

Verified:

- `npm test` → `tests 27, pass 27, fail 0`. New test: near and far pallet emptied at t = 0, still empty after `RESPAWN_MIN` s, both full after `RESPAWN_MAX` s, the far one at a new spot (> 900 from the nest), the near one at the old spot.

Open:

- Point 2 (two screenshots from the debug viewer after 1 and 3 min): with the current ticket numbers s2 died out after ~80 s (see NS-013), so nothing would be visible in the images. Done after NS-016, see addendum.

### Addendum after NS-016 (screenshots)

I was not allowed to touch the debug viewer. Instead of browser screenshots I rendered the field headless as PNG, with the same colours as `src/debug.js` (blue/white/green additive, gain 4, pallets green or grey, nest circle, agents in job colour). Run: s2, seed 1, final presets, script in scratchpad (not in repo).

- after 60 s (day 10, 1329 ants): `tickets/img/NS-014-s2-60s.png`
- after 180 s (day 30, 682 ants): `tickets/img/NS-014-s2-180s.png`

![s2 after 60 s](../img/NS-014-s2-60s.png)
![s2 after 180 s](../img/NS-014-s2-180s.png)

After 3 min most roads lead to different pallets than after 1 min, e.g. new far right and far bottom right. Several roads from 1 min (top left, bottom left) have disappeared. Grey dots are empty pallets waiting for their regrowth. Roads are straight because carriers go home via path integration (NS-013).

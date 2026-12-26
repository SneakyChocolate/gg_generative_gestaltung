# NS-093 Ants use the nest entrances

Milestone: M6 · Category: sim · Priority: P1 · Size: M · Assignee: agent · Depends on: –

## Goal

Ants walk to an entrance and disappear there. Nobody runs to the middle of the mound any more.

## Context

The mound has five entrances, but the sim does not know them. `forage()` in `food.js` uses `seek = nest`, so satiated ants and ants going home at night steer at the exact centre (0, 0). There is no arrival rule either: they overshoot, turn and mill around on the top. `antVisibility()` in `nest.js` hides this by shrinking ants on the open dome.

Carriers never get that far. They drop their food at the nest radius (300) and turn around, still outside every entrance.

Measured with drawn worlds, seeds 1 / 7 / 42, six days from day 32:

| | Seed 1 | Seed 7 | Seed 42 | Evenly spread |
|---|---|---|---|---|
| ants in the nest by day that are within 60 units of the centre | 16 % | 18 % | 17 % | 4 % |
| the same, satiated ants only | 42 % | 38 % | 38 % | 4 % |
| the same at night, all ants | 20 % | 27 % | 31 % | 4 % |
| ants in the nest by day that are at an entrance | 2.5 % | 2.5 % | 2.5 % | – |

## Implementation

1. The entrances become part of the sim: position and radius in sim units on `sim.nest`. `nest.js` derives its three units from the same list, so there is one source.
2. Every homing ant (carrying, satiated, night) seeks the **nearest** entrance. That keeps the path off the top of the dome.
3. Arrive instead of seek: slow down near the entrance. This is needed, not decoration. The turning radius is `v / SEEK_TURN`, about 30 units at speed 120 and 42 for a fast scout, while the small entrances have a radius of only 17 to 19.
4. New agent state `inside`. Food is delivered at the entrance. A carrier comes straight out again; a satiated ant stays until its energy is below `E_REPRO`; at night everyone stays until dawn.
5. Ants that are inside do not move, leave no trail and are not drawn in stations 2 and 3. They still use energy, and feeding and reproduction treat them as in the nest.
6. They come out at an entrance, heading outwards, spread over the first seconds of the day. Children start inside.
7. Reduce `antVisibility()` to the fade at the entrances. Remove the rank rule for the open dome.

## Formulas

Arrive after Reynolds 1999: `v = v_max · clamp(d / 60, 0.25, 1)`, `d` = distance to the entrance.

## Files

Changed: `src/sim/sim.js`, `food.js`, `movement.js`, `life.js`, `agents.js`, `src/render/station3/nest.js`, `crowd.js`, `src/render/station2.js`, tests.

## Done when

- [x] Test: a homing ant from any direction reaches an entrance and gets `inside`, for the slowest and the fastest speed
- [x] The table above measured again: visible ants within 60 units of the centre at 4 % or less
- [ ] No ant shrinks further than 0.3 three units from an entrance
- [x] `tools/sweep.mjs --world --rocks`, 20 seeds, day 45: 20/20 colonies alive (now 20/20)
- [x] Station 1 unchanged, determinism test green
- [ ] Video of the mound: dusk, night, dawn

## Risk

The way home gets longer, so the balance shifts. The gene figures in the README have to be measured again, once, together with NS-097 and NS-100.

## Sources

- Reynolds (1999): Steering Behaviors for Autonomous Characters (arrival)

## Result

**Done.** Entrances live in `src/sim/params.js` (`ENTRANCES`) and `nest.js` derives its positions from them. Homing ants seek the nearest one, slow down, get `inside`, deliver there and come out again after about half a second. Satiated ants stay until they need food, at night everyone stays.

| Visible ants on the mound within 60 units of the centre | Seed 1 | Seed 7 | Seed 42 |
|---|---|---|---|
| before (all ants in the nest, day) | 16 % | 18 % | 17 % |
| now | 1.7 % | 1.3 % | 1.0 % |

- Test: carriers from 24 directions, speed 60 and 120, all get in and deliver.
- 100 drawn worlds with rocks, day 45: all colonies alive. Station 1 still dies on day 6 to 8 (seeds 1 to 8).
- Pictures: `img/NS-093-entrance.jpg`, `img/NS-093-crest.jpg`.

**Deviations:** the entry distance is 17 units for every entrance, so an ant is already shrunk to almost nothing when it disappears. The trail test in `food.test.js` now measures from the entrance instead of the nest centre, with the same 3x threshold. `stats.test.js` runs 9 days, because the first deaths come later.

**Open:** ants still cross the mound on foot while searching. No video made, checked in still pictures of two full rides.

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

Found in the review and fixed: the ant followed by the camera stayed visible at full size while it was inside the nest. It now disappears like the others, the camera waits 1.2 s and moves on. The camera also estimates how long an ant will stay in view before choosing it. In 18 of 20 worlds the shot now lasts at least 11 s.

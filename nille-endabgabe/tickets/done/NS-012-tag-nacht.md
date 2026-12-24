# NS-012 Day-night cycle

Milestone: M2 · Category: sim · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-011

## Goal

The sim has days. At night ants go home; at dawn feeding, births and the statistics entry happen.

## Context

Planned in the original, never built: "Day cycle, hunger, reproduction and mutation at night" (README and TODOs in the repo). This final submission completes that for the first time.
One day is the rhythm of the charts in station 1 (one data point per day). The camera stays ~8 s per station, which is why days are short.

## Implementation

- `sim.clock = { tick, day, dayProgress, isNight }`, `DAY_SECONDS = 6`, `NIGHT_FRACTION = 0.35`. `isNight = dayProgress > 1 − NIGHT_FRACTION`.
- At night: all agents target the nest (seek as when carrying), leave no pheromone.
- The transition night → day calls `onDawn(sim)` in exactly this order:
  1. Feeding from `nest.stock` (NS-013)
  2. Reproduction (NS-013)
  3. Statistics entry (NS-015)
  4. `day++`
- `sim.js` is responsible for the order. The individual steps stay in their files.

## Files

Changed: `src/sim/sim.js`, `src/sim/movement.js` or `src/sim/food.js` (night target), `src/sim/params.js`.

## Done when

- [x] Test: after `3·DAY_SECONDS·SIM_HZ` ticks `day === 3`, `onDawn` ran exactly 3 times
- [x] Debug viewer: at night everyone visibly goes home, background gets darker (viewer adjustment allowed)

## Result

Files:

- changed `src/sim/sim.js`: `clock = { tick, day, dayProgress, isNight }`. `advanceClock` counts the tick up, calls `onDawn(sim)` at the transition night → day (`tick % (DAY_SECONDS·SIM_HZ) === 0`) and then sets `dayProgress` and `isNight = dayProgress > 1 − NIGHT_FRACTION`. For now `onDawn` only does `day++`; the steps from NS-013/NS-015 come before it.
- changed `src/sim/food.js`: at night no pheromone, no pallet search, nest as target (see deviation). Anyone who reaches the nest at night with food still delivers it.
- changed `src/sim/life.js`: costs ×2 for agents outside the nest at night (NS-011).
- changed `src/sim/params.js`: `NIGHT_FRACTION 0.35` (`DAY_SECONDS 6` already since NS-011).
- changed `src/sim/sim.test.js`: two new tests (day 3 after `3·180` ticks with exactly 3 day changes; at night everyone with the nest in sight seeks the nest, the field does not grow).
- changed `src/sim/food.test.js`, `src/sim/movement.test.js`: the road test (NS-006) and "no agent leaves the world" (NS-005) now run with `WITHOUT_LIFE_CYCLE` (no night, costs 0, no aging). They check roads and movement. With night and death they fail on extinction (ratio 0.008, max. distance 1036 instead of 2000), not on what they are supposed to test.

**Deviation: nest as target only within sight.** Built is "seek as when carrying": a carrier steers to the nest when it is in sight. I measured and discarded the literal reading (everyone at night steers to the nest, no matter how far away). With 3.9 s days and 60–120 units/s, every night pulls everyone back, no agent ever gets more than 900 from the nest, and only the nearby pallet (20 units) is ever emptied. Measurement with immortal agents over 120 s, every 20 s, stock / agents > 900 from the nest, seed 1:

```
no night          25/219  78/291 117/320 157/346 197/349 227/378
night literal     20/0    20/0    20/0    20/0    20/0    20/0
night in sight    22/109  49/139  64/151  83/174 103/170 120/178
```

An additional switch to the trail weights of the carriers (follow blue) brought nothing (stock 75 instead of 120) and is not included.

Verified:

- `npm test` → `tests 22, pass 22, fail 0`.
- Homecoming headless (s2, seed 1, script in scratchpad): share at the nest when night falls → at dawn 33 % → 57 %, 44 % → 60 %, 52 % → 70 %. Mean distance to the nest decreases every night (e.g. 492 → 433).

Open:

- Point 2 (debug viewer) not done. I was not allowed to touch `src/debug.js` and `debug.html` in this pass, because work was happening on them in parallel. For the darker background, scaling `BACKGROUND` with `sim.clock.isNight` in the viewer would be enough. The info line already shows `Tag`, because `clock.day` exists now.
- Days are very short compared to the world (one night = 2.1 s ≈ 190 units of travel). Ants far away do not get home at night and pay double. This is selection pressure on speed, but a balancing topic (NS-016).

Addendum (review): `src/debug.js` lays `rgba(0,0,20,0.55)` over the field at night. Checked with Playwright, seed 1: at t = 5 s dark, ants gather at the nest.

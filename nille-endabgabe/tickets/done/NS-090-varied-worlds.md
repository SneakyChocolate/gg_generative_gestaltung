# NS-090 Every run gets its own world

Milestone: M5 · Category: sim · Priority: P1 · Size: M · Assignee: agent · Depends on: –

## Goal

The seed sets the living conditions of the colony, so that selection pushes in visibly different directions from run to run.

## Context

The assignment rejects "a process that always runs the same". Today the seed only changes positions and start genes. In the four seeds measured so far the genes drifted the same way (faster, less wobble, smaller), so ancestor and descendant look alike between runs. This changes the conditions under which the rules act, not the rules: no prepared variants to choose from, values are drawn continuously.

## Implementation

1. Measure first with `tools/sweep.mjs`: one world parameter at a time (`foodFar`, `palletAmount`, `NIGHT_FRACTION`, `C1`, `C2`), 8 seeds, days 32 and 45. Keep only parameters that change the direction or strength of a gene shift and do not kill the colony.
2. `src/sim/world.js`: `worldOf(seed, params)` draws each kept parameter uniformly from the measured safe range, with its own RNG stream so existing draws do not shift.
3. Apply to the colony (`s2`) on start and restart. Station 1 stays as it is.
4. Show the world in one subtitle line in German ("karges Jahr, lange Nächte").
5. README section 4: which values the seed draws.

## Done when

- [x] Measurement table in the result
- [x] Test: same seed gives the same world
- [x] 20 seeds: at least 19 colonies alive at day 45
- [x] At least two genes end in opposite directions, or clearly different strength, across seeds
- [ ] Screenshots of the ancestor pair for three seeds that differ to the eye

## Measurement (25.12.2026)

`node tools/sweep.mjs --seeds 8|20 --days 32|45`, station s2, without the rock obstacles of the app. Shift = change of the gene mean in percent of the gene range, day 45.

One parameter at a time (8 seeds, all colonies survived):

| Parameter | Values | speed | sight | wobble | size |
|---|---|---|---|---|---|
| `foodFar` | 20 → 180 | +29 → +26 | **+10 → −6** | −18 → −20 | −25 → −15 |
| `NIGHT_FRACTION` | 0.1 → 0.6 | +23 → +33 | **+7 → −37** | −17 → −27 | −12 → −13 |
| `C1` (cost of speed) | 0.15 → 0.6 | **+32 → +3** | +1 → −4 | −19 → −22 | **−7 → −24** |
| `palletAmount` | 30 → 250 | +29 → +25 | weak | −28 → −20 | weak |
| `C2` (cost of sight) | 0.02 → 0.2 | weak | weak | weak | weak |

Keep `foodFar`, `NIGHT_FRACTION`, `C1`. Drop `palletAmount` and `C2`.

Limits from the combinations (20 seeds):

- `foodFar` 30, `NIGHT_FRACTION` 0.55, `C1` 0.55: only 15 % of the colonies survive.
- `foodFar` 150, `NIGHT_FRACTION` 0.15, `C1` 0.15: up to 5000 ants (capacity), too many to render.
- Range `foodFar` 40–80, `NIGHT_FRACTION` 0.2–0.5, `C1` 0.2–0.45: speed +5 to +31, sight −18 to +5, size −29 to −10. Seven of eight corners keep 95–100 %; the poorest corner (40 / 0.5 / 0.45) keeps 75 %. Largest colony 2444.

Proposed range: `foodFar` 40–70, `NIGHT_FRACTION` 0.2–0.5, `C1` 0.2–0.4. Not measured yet; the "20 seeds" criterion checks it. Also check the frame rate with the richest world.

## Result

The seed now sets three living conditions of the colony: `foodFar` 40–70 (integer), `NIGHT_FRACTION` 0.2–0.5, `C1` 0.2–0.4. The proposed ranges held, nothing was narrowed. Station 1 is unchanged.

**Files**
- New `src/sim/world.js`: `worldOf(seed, params)` returns a copy of the preset with the drawn values (own RNG stream), `describeWorld(params)` the German line. New `world.test.js`.
- `src/main.js`: colony created and restarted with its world; `PARAMS.s2` itself is never changed.
- `director/path.json`, `director/camera.js`: the nest overview before the ancestor pair shows the world line instead of „Heute · Three.js · 3D“.
- Beyond the ticket: `render/station2.js` sized the food circles by the number of sources at creation, which would break after a restart into a richer world; capacity is now the upper end of the range.
- `tools/sweep.mjs`: options `--world` (drawn worlds, one row per seed) and `--rocks` (the app's obstacles, built in node from the station 3 modules).
- `README.md`: section 4, rule 8, „Veränderung über die Zeit“.

**Words:** only values in the lower or upper third are named (karges/reiches Jahr, kurze/lange Nächte, leichte/mühsame Wege for `C1`), otherwise „ein gewöhnliches Jahr“.

**Measurement, drawn worlds, day 45** (shift of the gene mean in percent of the gene range)

| Run | alive | speed | sight | wobble | size |
|---|---|---|---|---|---|
| 20 seeds, no rocks | 20/20 | mean +21 | mean −1 | mean −21 | mean −17 |
| 20 seeds, rocks | 20/20 | +10 to +35 | −7 to +13 | −33 to −13 | −26 to −10 |
| 200 seeds, rocks | 200/200, at most 2009 ants | +3 to +40 | −36 to +21 | −37 to −5 | −37 to −3 |

Corners of the range (20 seeds each, rocks): all 8 keep 20/20. Extremes: speed +8 (40 or 70 / 0.2 / 0.4) to +31 (40 or 70 / 0.5 / 0.2), sight −18 (70 / 0.5) to +4 (40 / 0.2 / 0.2). The poorest corner (40 / 0.5 / 0.4) gets down to 17 ants in one seed.

Gene directions: sight goes both ways, speed and size differ clearly in strength. Speed, wobble and size keep their sign in every one of the 200 seeds. Most single seeds are moderate; the large differences come from worlds near the ends of the ranges.

**Screenshots** (`tickets/img/NS-090-seed{130,58,10}-{pair,world}.png`, day 45)
- Seed 130 (reich, kurze Nächte, leichte Wege): size 1.00 → 0.95, speed 90 → 105.
- Seed 58 (karg, lange Nächte, mühsame Wege): size 1.00 → 0.85, speed 91 → 109, wobble 2.28 → 1.48.
- Seed 10 (reich, kurze Nächte, mühsame Wege): size 1.00 → 0.94, speed 89 → 96.
- **Differ to the eye only partly:** the descendant of seed 58 is visibly smaller than the other two. Seeds 130 and 10 look nearly the same. Camera framing also differs with the terrain.

**Checked** (M1 Max, Chrome, 1728x996, pixel ratio 1.5, build over `file://`)
- `npm test` 38/38, `vite build` ok, no console errors.
- After the restart at the end of a ride, params and obstacles equal a fresh load with `?seed=` of the logged seed, and 3000 steps from there give identical positions.
- Frame rate at day 45, 5 s per shot, richest world (seed 130, about 1800 ants) against the previous commit with the same seed (about 500 ants): station 2 120/120, road 76/82, nest 70/79, pair 69/78 fps; pair shot 31 of 345 frames over 20 ms (before 3 of 388). Other processes loaded the machine during part of this. Seed 7 (about 500 ants): 82 to 120 fps.

**Open**
- Screenshot criterion met only for contrasting worlds, see above.
- The 30 minute soak (`tools/soak.mjs`) was not repeated; README section 6 still has the old figures.
- The debug viewer (`debug.html`) still runs the preset without a drawn world.

## Accepted (25.12.2026)

The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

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

- [ ] Measurement table in the result
- [ ] Test: same seed gives the same world
- [ ] 20 seeds: at least 19 colonies alive at day 45
- [ ] At least two genes end in opposite directions, or clearly different strength, across seeds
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

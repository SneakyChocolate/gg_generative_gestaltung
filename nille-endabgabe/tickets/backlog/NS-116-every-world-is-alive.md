# NS-116 Every world looks alive

Milestone: M8 · Category: sim · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-115

## Goal

Whichever seed the lecturer gets, the nest is busy and the worlds still differ.

## Context

The page starts with a random seed. Of 48 seeds (without obstacles) none died out, but on day 44 the median was 173 ants, 17 worlds had fewer than 150 and 4 fewer than 100. The largest had 497. In seed 58 the nest looks deserted.

The small worlds mostly combine expensive walking (`C1` near 0.4) with long nights. Many colonies also shrink between day 32 (end of the time-lapse) and day 44 (end of the ride).

## Implementation

1. `tools/sweep.mjs` with `world` and `rocks`, at least 48 seeds, days 32 and 44. Do this after NS-115, because queueing changes the numbers.
2. Find out why colonies shrink after day 32: food used up, age, or nights.
3. Move `WORLD_RANGES` or the shared energy values so that the harsh corner still feeds a colony. Keep the three conditions and their words.
4. **Do not** discard weak seeds or choose from a list of good ones: the assignment forbids prepared variants.
5. Measure the gene table in README section 3 again with 100 seeds. The neutral gene must stay near zero.

## Files

Changed: `src/sim/world.js`, `params.js`, `README.md` (tables in sections 3 and 4), `ressources/vortrag.md` (figures).

## Done when

- [ ] 48 seeds with obstacles, day 44: none below 150 ants, none above about 700
- [ ] Largest world still at least twice the smallest
- [ ] Speed and wobble still shift clearly more than the neutral gene
- [ ] Frame rate of the largest world meets NS-114
- [ ] README and talk notes carry the new figures

# NS-115 Ants queue at doors and food

Milestone: M8 · Category: sim · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-114

## Goal

At nest entrances and food, ants wait and pass each other instead of standing inside one another.

## Context

By day 37 to 49 % of the ants outside touch a neighbour and 5 to 6.5 % overlap deeply (seeds 7, 21, 58, 130). About 40 % of the deep cases lie in the two zones where `neighbors.js` switches all pushing off: 50 units around entrances, 45 around food. Seed 130 shows a carpet of ants on the nest, right behind the ancestor pair.

**Trap, known from NS-097:** harder queueing halved the colony because food arrived too slowly. Population is therefore part of the acceptance.

Rocks and plants are fine: no ant was measured inside an obstacle.

## Implementation

1. In the zones, weaken the push instead of removing it. Start small and increase while watching the population.
2. Several contact points around a food source: an ant heads for the nearest free side, not for the centre.
3. Entrances: ants going out leave to the side, ants coming in keep the middle.
4. If a jam remains, choose the entrance by distance **and** crowding. This also spreads the carpet over all five doors.
5. Stay deterministic: collect corrections first, then apply them. No new randomness outside `sim.rng`.

## Files

Changed: `src/sim/neighbors.js`, `food.js`, `movement.js`, with tests.

## Done when

- [ ] Deep overlaps at most 2 % overall, seeds 7, 21, 58, 130
- [ ] Mean population on day 44 over 48 seeds at least 90 % of before
- [ ] No ant is stuck at a door for longer than one day (test)
- [ ] Same seed, same state (existing test)
- [ ] Sim step costs at most 0.5 ms more
- [ ] Pictures of shot 11 with seed 130, before and after

## Sources

- Dussutour, Fourcassié, Helbing, Deneubourg (2004): Optimal traffic organization in ants under crowded conditions. Nature 428, 70–73
- Bender, Müller, Macklin (2017): A Survey on Position Based Dynamics. Eurographics tutorial

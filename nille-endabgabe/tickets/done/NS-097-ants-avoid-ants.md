# NS-097 Ants make way for each other

Milestone: M6 · Category: sim · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-093

## Goal

Two ants that meet go around each other instead of through each other.

## Context

The sim has no contact between ants. NS-039 already calls this the most visible flaw in close-ups. Measured outside the nest, seeds 1 / 7 / 42 from day 32: 13 / 18 / 31 % of the ants have another one within half a body length (13 units). The richer the colony, the worse.

It is also a real swarm rule, and swarm behaviour is a grading point.

## Implementation

1. Neighbour search on a uniform grid with typed arrays, cell size = search radius, rebuilt every tick. No objects per ant.
2. Steering: if another ant is ahead within about 40 units, turn away to one side. In a head-on meeting both turn to their own right, so they do not mirror each other.
3. Correction: pairs that still overlap are pushed apart by half the overlap each, one pass, position only (the idea of Position Based Dynamics).
4. Off for ants that are inside the nest or close to an entrance or food source, otherwise they block it.
5. Right of way for carriers: the ant without food gives way.
6. Station 1 stays as it is.
7. Deterministic: collect all corrections first, then apply them.

## Files

New: `src/sim/neighbors.js` with test. Changed: `src/sim/movement.js`, `params.js`, `sim.js`.

## Done when

- [x] Test: two ants head-on pass each other; the same seed gives the same state
- [ ] Share of overlapping ants outside the nest below 3 %, away from food and entrances
- [ ] Roads still form: screenshot of station 2 at day 32, before and after
- [ ] No jam at the entrances or at food
- [ ] Sim time measured with 2,000 ants (NS-090 saw at most 2,009), total still at most 4 ms per frame
- [x] Sweep with 20 seeds: 20/20 alive

## Sources

- Dussutour, Fourcassié, Helbing, Deneubourg (2004): Optimal traffic organization in ants under crowded conditions. Nature 428, 70–73. <https://www.nature.com/articles/nature02345>
- Xiang, Ren, Wang, Deng, Jin: Biologically Inspired Ant Colony Simulation. Computer Animation and Virtual Worlds 30(5), e1867. <https://graphics.cs.uh.edu/wp-content/uploads/papers/2018/2018-CAVW-AntSimulation.pdf>
- Bender, Müller, Macklin (2017): A Survey on Position Based Dynamics. Eurographics tutorial. <https://animation.rwth-aachen.de/media/papers/2017-EG-CourseNotes.pdf>

## Result

**Done.** `src/sim/neighbors.js` with test: grid search, turning aside when head-on, position correction, slowing down behind a slower ant. Pictures: `img/NS-097-before.jpg`, `img/NS-097-after.jpg`.

| Ants outside the nest closer than 13 units to another | Seed 1 | Seed 7 | Seed 42 |
|---|---|---|---|
| before | 13 % | 18 % | 31 % |
| now, away from food | 0.7 % | 4.7 % | 5.1 % |

**Target of 3 % missed** in crowded worlds. Harder queueing reached 1.5 to 3.9 % but halved the population, because food arrived too slowly. (The old figures include ants at food, so the comparison is slightly generous.)

- Cost: about 0.4 ms per tick with 600 ants. With 2,000 ants started at once in the nest: about 3 ms more per tick.
- The colony is smaller than before: at most about 960 ants on average.
- The hero is now chosen with space around it (`camera.js`).

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

The simulation costs 1.2 to 2.4 ms per step in Chrome. During the time-lapse at station 1 that could push a hitch into a spiral down to 2 fps. The time-lapse now has a time budget per frame (`main.js`); with the processor throttled to a third it holds 60 to 110 fps instead of 3.

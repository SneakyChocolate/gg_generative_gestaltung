# NS-071 Predator: antlion (not planned)

Milestone: optional · Category: sim + render-s3 · Priority: P2 · Size: M · Assignee: agent · Depends on: NS-087 · **Not planned**

## Goal

Only an idea for later. The grading point "flight / hunting behaviour" belongs to an earlier assignment and does not apply here (confirmed by Philipp, 24.12.2026), so nothing requires a predator.

## Context

Decision of 24.12.2026: **no predator.** Selection by starvation works: over 33 days, speed, steadiness and size shift in the same direction in all 4 tested seeds.
This replaces the earlier plan of a spider. A convincing spider needs research into anatomy, an eight-legged gait and hunting behaviour. An antlion larva does not: it sits buried at the bottom of a sand funnel, only its jaws are visible, and it never walks. It really hunts ants, so it fits the world.

## Implementation (sketch, refine before start)

- Sim: 1–2 funnels at fixed places by seed, away from nest and roads, radius ~120 sim units.
- **Hunting:** if an ant enters the funnel, the larva throws sand. The ant is pushed towards the centre. In the centre it is caught: death, counted in `deaths`. Then a pause of some seconds.
- **Flight:** ants that perceive a funnel in which something moved turn away (Reynolds Flee), overriding all other goals. Inside the funnel they run uphill at full speed. Fast ants escape more often, so speed is selected even more strongly.
- Render: funnel in the height function, fine sand, two curved jaws, a few flying grains.
- Station 2: funnel as a red circle outline. Rule from the concept: red = danger.
- Run the balancing sweep again (NS-016).

## Done when

- [ ] Test: ants in the danger zone move away from the centre
- [ ] Video: one ant is caught, one escapes
- [ ] Colony survives 60 days in at least 8 of 10 seeds

## Sources

- Reynolds 1999: Flee

# NS-071 Spider as predator (optional)

Milestone: optional · Category: sim + render-s3 · Priority: P2 (P1 if NS-101 finds that the point counts) · Size: L · Assignee: agent · Depends on: NS-101, NS-037

## Goal

A spider hunts in station 3, ants flee. Covers the assessment point "flight behavior / hunting behavior".

## Context

Decision of 2026-12-19: **no predator**, selection only via food and hunger. The assessment however names "flight from predatory fish / hunting behavior" as 1 of 5 points (probably copied from HA5). Only implement if NS-101 shows that the point counts.
Model from HA5 (`../../ha5/`, `../../ha5/zig-implementation.md`): anticipatory hunt of the next prey, predator faster but less agile. `spiderGeometry()` exists in `../mockups/shared.js`.

## Implementation (sketch, refine before start)

- Sim: one predator agent in s3 (own small structure, not in `agents`), pursuit (Reynolds) toward the nearest ant in sight, catch radius, cooldown.
- Ants: flight (Reynolds flee/evade) when a spider is in `gSight`, overrides all other goals. Eaten = death, counts in `deaths`.
- New gene theme: sight now pays off twice → selection becomes more interesting.
- Render: spider as a model with walking animation (8 legs, gait: alternating groups of four).
- Concept rule: "Red = danger".

## Sources

- Reynolds 1999: Pursuit, Evasion, Flee

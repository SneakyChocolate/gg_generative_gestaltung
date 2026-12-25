# NS-088 Finale: ancestor and descendant

Milestone: M6 · Category: director · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-039, NS-084, NS-085

## Goal

Two detailed ants stand face to face in front of the nest entrance: the average ant of the first day and the average ant of today. Selection becomes visible as a body, without a chart. Different in every run.

## Context

`stats.meanSpeed`, `meanSight`, `meanDrunk`, `meanSize` hold one value per day. Index 0 is the ancestor, the last index the descendant. The body comes from `formOf` (NS-084).
Without exaggeration the difference is only about 15 % in leg length, so it is doubled for this image and stated openly in the README, like a caricature.

## Implementation

- Build both models with `createAnt`, spread over several frames (see NS-039), before the camera arrives.
- Place them on the flat spot in front of the main entrance (NS-085), slightly turned towards the camera, idle animation of the studio (antennae, breathing, small steps). The colony keeps walking around them.
- Ancestor slightly desaturated and dusty, descendant in full colour.
- Subtitle: „Tag 1“ and „Tag N“ with the real day number. No further text.
- If the colony has died out: only the ancestor stands there, subtitle „Tag 1“. This is a valid ending too.
- Free both models on restart with `dispose()`.

## Formulas

`t' = clamp(0.5 + 2 · (t − 0.5), 0, 1)` per gene, with `t` = position of the mean in the gene range.

## Files

New: `src/director/ancestors.js`. Changed: `src/director/path.json`, `src/director/overlay.js`.

## Done when

- [ ] Test person names at least one difference without help
- [ ] Two seeds: different pairs
- [ ] No frame longer than 20 ms while building
- [ ] Extinct colony tested

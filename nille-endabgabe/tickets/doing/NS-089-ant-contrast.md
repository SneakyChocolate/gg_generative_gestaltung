# NS-089 Ants stand out against food

Milestone: M5 · Category: look · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-086, NS-087

## Goal

In wide and medium views the eye finds the ants and their roads first, the food second.

## Context

Since NS-086 and NS-087 the red raspberries are more conspicuous than the ants. The colony is the subject of the work.

## Implementation

- Compare wide and medium views with `?seed=1`, before and after.
- Tone down the berries first (saturation, brightness, clearcoat), then lift the ants (rim light, gaster brightness) only if that is not enough.
- No outlines, no markers, no glow on the ants.

## Files

Changed: `src/render/station3/food.js`, if needed `src/render/station3/antMaterial.js`.

## Done when

- [ ] Before/after screenshots, wide and medium, in `tickets/img/`
- [ ] Berries are still recognisable as berries in close-up
- [ ] No measurable GPU cost
- [ ] Philipp has approved the look

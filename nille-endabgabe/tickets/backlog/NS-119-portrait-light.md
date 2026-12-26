# NS-119 The portrait ant stands in good light

Milestone: M8 · Category: director · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-118

## Goal

The chosen ant can be read clearly in every run, also when it walks through shade.

## Context

In `video.mp4` the ant walks into almost black shadow during the portrait and only the blue band stays visible. `chooseHero` in `camera.js` weighs distance, genes, neighbours and time in view, but not light.

The sun stands at 20°, so shadows are about 2.7 times as long as the object is high. An ant that starts in the sun can still walk into shade.

## Implementation

1. Estimate shade in `chooseHero` for the ant's place and for its likely path to food or nest: stretch each obstacle's circle along the sun direction, or cast a few rays. Add it as a penalty, not as a ban.
2. Lift the shade itself: somewhat more sky light near the ground, so shade is dark but not black.
3. Soft rim light on the hero only, from the sun side, fading in with the portrait. It must look like forest light, not like a spotlight.
4. Check night: NS-092 must stay visible.

## Files

Changed: `src/director/camera.js`, `src/look/lights.js`, `src/render/station3/antMaterial.js`.

## Done when

- [ ] 20 seeds: the ant is in the sun for at least two thirds of the portrait in at least 16 of them
- [ ] Legs and head can be told from the ground in every screenshot, also in shade
- [ ] Portrait is not cut short more often than before
- [ ] Before/after pictures in `tickets/img/`, approved by the author

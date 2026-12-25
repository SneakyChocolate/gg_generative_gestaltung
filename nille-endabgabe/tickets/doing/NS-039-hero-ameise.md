# NS-039 Hero ant: the studio model in the living colony

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-083, NS-084

## Goal

While the camera moves towards one ant, that ant becomes the complete studio model with hairs, facet eyes and segmented antennae. It is a real ant of the colony: same position, same genes, same path.

## Context

This is the moment in which the modelling work is shown. The full model costs 457,000 triangles and 130 ms to build, so it exists only for the ant in focus. Near and crowd levels: NS-083.
`createAnt(form, presetName)` returns `{ root, body, update, applyPreset, setLayers, dispose, state }`. Legs are separate meshes with inverse kinematics. In mode `'laufen'` it steers itself in circles on flat ground, which we do not want.

## Implementation

1. **Choosing:** at the start of the metamorphosis, the director takes a porter that is young (age under 2 days), carries food and has a gene far from the average. Young, so that it lives through the portrait: a life lasts about 60 s.
2. **Building without a hitch:** split `createAnt` into steps (body parts, hairs, legs, antennae) and do one per frame. No frame above 20 ms. Compile the shaders beforehand with `renderer.compile`.
3. **Driving:** add a mode `'extern'` to `update`. Phase comes from `odometer`, stride from speed. Position and direction come from the interpolated sim pose (NS-083), not from the model. Every foot reads `heightAt` at its landing point, so that it stands on the relief.
4. **Swapping:** from near level to hero at the same phase and pose when the ant is ~150 px tall on screen. Hide its instance in the near level.
5. Scale from the bounding box of the model to `ANT_LENGTH · gSize`. Forward axis +z → +x.
6. **Death:** if the hero dies during the portrait, the model stays, stops walking and sinks down (body lowers, legs pull in). The camera holds 2 s and moves on. Starving is part of the story, no replacement ant.
7. `hero.target` (Object3D at head height) for director and depth of field.

## Files

New: `src/render/station3/hero.js`. Changed: `src/render/station3/hero/ant-v2.js`, `crowd.js`.

## Done when

- [ ] Close-up: hairs, facet eyes and abdomen bands sharp (screenshot)
- [ ] Video of the approach: the moment of swapping cannot be found
- [ ] Feet do not slide and do not sink in on a slope
- [ ] Death during the portrait tested (remove the agent by hand)
- [ ] No frame longer than 20 ms while building

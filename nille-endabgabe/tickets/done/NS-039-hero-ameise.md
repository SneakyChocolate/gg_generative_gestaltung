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

- [x] Close-up: hairs, facet eyes and abdomen bands sharp (screenshot)
- [ ] Video of the approach: the moment of swapping cannot be found
- [ ] Feet do not slide and do not sink in on a slope
- [x] Death during the portrait tested (remove the agent by hand)
- [x] No frame longer than 20 ms while building

## Result

The ant in focus is now the full studio model. It is one living ant from choice to the end of the loop; the handover to a neighbour is gone.

**Files**
- New `station3/hero.js`: builds over several frames (6 ms per frame, then `compileAsync`, then upload in batches), swaps at 150 px body length (back below 130 px), poses from the same interpolated pose as the crowd, `hero.target` at head height.
- `hero/ant-v2.js`: `buildAnt` as a generator (`createAnt` runs it to the end), mode `extern` with world-planted feet on `heightAt`, collapse.
- `crowd.js`: `follow`, `walkerOf`; skips the hero's instance.
- `director/camera.js`: new choice, no replacement ant, 2 s hold on death, fallback to the nest entrance if there is no ant.
- Beyond the ticket list: `antMaterial.js` (job accent, far gaster brightness, soil reflections, relief scale, limb shadow and crumb for the hero, so the swap does not show), `bakeAnt.js` (export of the crumb), `index.js`, `main.js` (renderer passed on).

**Deviations**
- The ant is chosen 4 s before the end of the road shot, not at the start of the metamorphosis. 27 s earlier it would usually be across the map or inside the nest at the approach.
- The criteria are weights, not filters. All 5 seeds gave a porter younger than 2 days; only 1 of 5 carried food at the choice.
- Scale uses `STUDIO_LENGTH` as the baked levels do, not a new bounding box.
- Hairs and pubescence fade in between 150 and 320 px.

**Checked** (M1 Max, real Chrome with Metal)
- Frame times: visible Chrome window, `requestAnimationFrame` intervals at 120 Hz, 1600x900 at pixel ratio 1.5. Seeds 1, 3, 5: no frame over 20 ms from before the choice to the end of the portrait, 120 fps in the portrait. In a second series of 5 runs, 2 had one frame of 20.6 and 22.9 ms about 1 s after the model was ready; cause not found. CPU of `hero.update`: at most 10 ms while building, under 2 ms afterwards.
- Restart, 5 times: `renderer.info.memory` 31 geometries and 11 textures after each (140 with the hero), 33 programs each time.
- Swap: same frame rendered with near level and with hero at 160 px (seeds 1, 3, 5): mean pixel difference 0.4 to 0.7, against 1.5 to 6.5 for one frame of normal motion. In the three seeds looked at, the ride itself swaps while the ant is outside the picture.
- Feet (seeds 1, 3, 5, 600 frames each): planted foot on the terrain (median and 95th percentile 0.0000 units), lowest tarsus vertex 0.000 to -0.003 (ant about 0.2). Planted feet that moved more than 0.001 units in a frame: 1 to 7 %, in sharp turns.
- Death (agent removed by hand): model stays and collapses, camera still for 2.0 s, then travels to the nest.
- Empty colony: ride continues, no errors. `npm test` 35/35, `vite build` gives one `dist/index.html`; ride and `?debug` over `file://` without console messages.
- `tickets/img/NS-039-closeup.png` (free camera, sim frozen), `NS-039-approach.mp4` (seed 5, 14 s, recorded frame by frame).

**Open**
- "Swap cannot be found" needs a human to watch the video.
- "Feet do not slide" not ticked: when the heading turns sharply a planted foot is dragged along.
- Other ants walk through the hero (no avoidance in the sim). In close-ups this is the most visible flaw.
- Newborn porters start with little energy. The choice asks for about 45 s of reserve, so a starvation death in the portrait is possible but not common.
- The approach sometimes passes close to berries, and on the walk-on the ant can leave the picture (seed 1); both come from the camera path.

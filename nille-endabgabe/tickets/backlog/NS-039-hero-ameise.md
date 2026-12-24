# NS-039 Hero ant

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-037

## Goal

One ant of the crowd is replaced for the portrait by the detailed model from ant-studio: same position, same genes, same movement. The camera can move in very close.

## Context

Concept, station 3: "Camera: first a portrait of an ant (show the texture), then pulling back to the group."
The hero ant is not an extra but a real agent of the sim. If it dies, another one is chosen.
Detail model: `createAnt(form, presetName)` from `../ant-studio/ant-v2.js` (line ~209), preset `'Rote Waldameise'`. Check the return value and structure there: are the legs separate meshes or baked in?
Follow camera as model: `../../ha5/follow-cam.js`.

## Implementation

1. Copy `ant-v2.js`, `ant-material-v2.js`, `ant-material.js`, `ant.js` to `src/render/station3/hero/` (cite source).
2. Scale size to `antLength · gSize` of the chosen agent, check the forward axis (convention +x), add an offset if needed.
3. Hero selection: the living agent with `job = 0` closest to the portrait camera point, as soon as the camera approaches station 3. Hide its instance in the crowd (matrix with scale 0).
4. Pose every frame as in NS-037. Legs:
   - separate meshes → rotate in JS with the same formulas as NS-036
   - baked in → assign `aLimb`/`aPivot` afterwards by proximity to the leg axes, or leave the legs static if the camera only shows the head. Justify the decision in the result.
5. Provide `hero.target` (Object3D) for the director and depth of field (NS-041, NS-044).

## Files

New: `src/render/station3/hero/*`, `src/render/station3/hero.js`.

## Done when

- [ ] Close-up screenshot: texture and hairs visible
- [ ] Hero moves with the sim, no jump when switching instance ↔ hero
- [ ] Hero death during the portrait does not cause errors (test: remove the hero agent manually)

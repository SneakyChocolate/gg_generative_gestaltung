# NS-112 Food in two levels of detail

Milestone: M8 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-111

## Goal

Berries and seeds look the same up close and cost almost nothing when they are far away.

## Context

Food is the largest single item: about 2.8 M triangles in every station 3 shot measured, counting picture and shadow. About 1,350 raspberry parts with some 600 triangles each and 1,500 seeds with some 390 are drawn in full, even behind the camera (`frustumCulled = false` in `food.js`).

Hiding a part by scaling it to 0 saves nothing here: its vertices are still processed. The count of drawn instances has to fall.

## Implementation

1. Far mesh per kind with a simple shape (about 80 triangles per drupelet or seed). It holds all sources.
2. Near mesh per kind with today's shape. It is filled only with sources close to the camera, packed from index 0, and `count` is set to match.
3. A source in the near mesh has scale 0 in the far mesh. Switch with hysteresis like `NEAR_ENTER` / `NEAR_LEAVE` in `crowd.js`.
4. Keep `aAnchor` in both meshes, the metamorphosis needs it. Keep the shrinking and growing of pieces.
5. Choose the distance by size on screen, so that the change cannot be seen.

## Files

Changed: `src/render/station3/food.js`.

## Done when

- [ ] Food below 0.4 M triangles per frame in shots 5, 7, 8 and 11
- [ ] No visible switch while the camera rides along the road (video)
- [ ] Metamorphosis and split picture unchanged
- [ ] Gain in shot 11 measured with `tools/shots.mjs`

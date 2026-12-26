# NS-113 Skip plants, litter and ground nobody sees

Milestone: M8 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-112

## Goal

The scene draws only what is in the picture or throws a shadow into it.

## Context

After food, these cost most (triangles per frame, picture + shadow): fern fronds 0.68 M, terrain 0.70 M (picture only), clods 0.40 M, leaf litter 0.38 M. Each is one large mesh around the whole plate, so three.js can never skip a part of it. In close shots the shadow camera covers only a few units, so most of the shadow work is wasted.

## Implementation

1. Split the instanced meshes (fronds, litter, clods, needles) into square cells of the plate, one `InstancedMesh` per cell with a correct bounding sphere and `frustumCulled = true`. three.js then culls separately for camera and sun.
2. Leave room in the bounding sphere for breeze, parting and metamorphosis, otherwise plants vanish at the edge of the picture.
3. Test whether far litter and clods need to cast shadows at all.
4. Terrain: same split only if the measurement shows a gain.
5. Watch the draw calls. Choose the cell size by measuring, not by feel.

## Files

Changed: `src/render/station3/surroundings.js`, `plants.js`, `scatter.js`, `clods.js`, if needed `terrain.js`.

## Done when

- [ ] These groups cost at most half as many triangles in shots 7, 8 and 11
- [ ] Nothing pops in or out in a full ride (video, seeds 21 and 130)
- [ ] fps in shots 4 and 12 (from above, everything visible) not worse than before

# NS-087 Macro world: leaves, moss, horizon

Milestone: M4 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-081, NS-043

## Goal

Seen from ant height, station 3 is a forest without an edge. No visible slab, no black void, no station 1 in the background.

## Context

Today the ground ends in a hard edge in front of a black background. There is also nothing tall in the picture, so the ants have no scale. A few very large, calm things work better here than many small ones.

## Implementation

- **Beyond the plate:** a wide ring of ground out to a radius of ~60, coarse, same material and height function without the rim drop. Ants stay on the inner 30 × 30. Appears with the metamorphosis (outer ring fades in with the end of the wave).
- **Haze:** exponential fog in warm grey-brown plus a matching background gradient. It hides the end of the ring and station 1. Only active with `w → 1`, stations 1 and 2 stay clear.
- **Large shapes at the edge,** out of focus most of the time: 5–8 fallen leaves (curved plane with veins in the normal map, translucent against the light), 2–3 twigs, one acorn, 3–5 moss cushions (instanced blades), blurred trunks as dark verticals in the haze.
- Translucent leaves: reuse the approach from ha5 (plant materials).
- Nothing large on the roads: respect `blocked()` in `scatter.js`. Large things that ants could walk through become obstacles as in NS-034.
- Everything placed by seed.

## Files

New: `src/render/station3/surroundings.js`. Changed: `terrain.js`, `scatter.js`, `index.js`.

## Done when

- [ ] Panorama from ant height: no edge, no void, no station 1 in any direction
- [ ] Scale is clear at first glance (berry, leaf, ant)
- [ ] Ants remain the most conspicuous thing in the picture
- [ ] Two seeds: visibly different places

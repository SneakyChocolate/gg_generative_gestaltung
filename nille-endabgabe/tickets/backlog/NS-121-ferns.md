# NS-121 Ferns that look like ferns

Milestone: M8 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-120

## Goal

The ferns hold up behind the nest and from above.

## Context

Each frond is a row of 25 pairs of flat strips with teeth (`fernFrond` in `plants.js`). From above, in shot 12, that reads as a green comb. One shape is used for all fronds. It has about 1,450 triangles, and a better one should not cost more.

References: `ressources/moodboard/12-farn-sauerklee.jpg`, `13-farnspirale.jpg`.

## Implementation

1. Leaflets with their own outline: broad at the base, pointed at the tip, small lobes. Slightly cupped, overlapping, bent by weight.
2. Two or three frond shapes that differ in length, bend and gaps, chosen by the seed. A few brown or torn tips.
3. Draw fine lobes with an alpha-tested texture instead of triangles if that looks better. Then check edges in the blur and in the shadow.
4. Darker rib, lighter underside, keep the light shining through.
5. Keep breeze, parting in front of the camera and metamorphosis working.

## Files

Changed: `src/render/station3/plants.js`.

## Done when

- [ ] Shots 5, 10 and 12 next to the moodboard picture
- [ ] Before/after pictures in `tickets/img/`, approved by the author
- [ ] Not more triangles than today, NS-114 targets still met

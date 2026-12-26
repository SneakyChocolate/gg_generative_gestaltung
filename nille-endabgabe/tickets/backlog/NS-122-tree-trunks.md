# NS-122 Tree trunks with bark

Milestone: M8 · Category: render-s3 · Priority: P2 · Size: M · Assignee: agent · Depends on: NS-121, optional NS-117

## Goal

The forest behind the nest has depth and material instead of smooth brown columns.

## Context

The nest mound shot is the first wide view of the 3D world, and the trunks fill its upper half. They are smooth cylinders with coarse vertex colours. They stand 32 to 55 units away and are always blurred, so large forms count and small ones do not.

References: `ressources/moodboard/04-nesthuegel-fichtenwald.jpg`, `06-kiefern-tiefe-sonne.jpg`.

## Implementation

1. Large bark plates and furrows as normal map and colour, stretched along the trunk. Generated, or from the NS-117 photos.
2. Less regular outline: slight bends, root flare, a few broken branch stubs.
3. Warm edge on the sun side, moss tint on the shaded side.
4. Two or three trunks nearer and darker, so the forest has layers. Keep the view of the nest free (`OPEN_VIEW`).

## Files

Changed: `src/render/station3/surroundings.js`.

## Done when

- [ ] Bark is recognisable in shots 5 and 10 in spite of the blur
- [ ] Before/after pictures in `tickets/img/`, approved by the author
- [ ] At most 0.3 ms more per frame

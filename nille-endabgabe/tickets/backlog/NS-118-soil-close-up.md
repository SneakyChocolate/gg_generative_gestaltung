# NS-118 Soil that stays sharp next to an ant

Milestone: M8 · Category: look · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-116, optional NS-117

## Goal

In the portrait the ground shows grains and fibres instead of a soft brown surface.

## Context

The crumb texture has 512 pixels for 2.5 units (`DETAIL_REPEAT` 12 on 30 units). That is about 41 pixels per ant length, stretched to several hundred pixels on screen. A finer layer exists (`DUST_SCALE`), but it only changes brightness: it has no relief, so low sun does not catch it.

## Implementation

1. Close-up layer in `soilMaterial.js`, blended in by distance to the camera: brightness **and** normal, at least 250 pixels per ant length.
2. Content: sand grains, short fibres, tiny stones. Generated from the seed, or made from the NS-117 photos (seamless, with the large light differences removed).
3. Hide repetition by mixing two rotated scales, as the existing layers do.
4. A few hundred real grains and fibres as instances around the chosen ant only, so the ground has an outline and shadows. Keep them flat enough for the feet.
5. With photos: embed as a compressed JPEG or WebP through `import`, at most 3 MB in total.

## Files

Changed: `src/render/station3/soilMaterial.js`, if needed `clods.js`, `README.md` (source of the photos).

## Done when

- [ ] Shots 8 and 11, seeds 7, 21, 58, 130: single grains visible in the sharp zone
- [ ] Before/after pictures in `tickets/img/`, approved by the author
- [ ] No flicker while the camera moves (video)
- [ ] No visible tiling in shots 5 and 12
- [ ] At most 0.7 ms more per frame, NS-114 targets still met

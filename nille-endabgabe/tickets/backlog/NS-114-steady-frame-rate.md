# NS-114 The ancestor shot runs smoothly

Milestone: M8 · Category: look · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-113

## Goal

The slowest picture of the ride stays above 60 fps with a margin, at full sharpness.

## Context

Shot 11 shows two full studio ants, about 120 ants in the near level (1.7 M triangles with shadow) and ambient occlusion at once.

`keepFluid` in `main.js` lowers the pixel ratio when frames get slow but never raises it again. One short dip makes the picture softer until the page is reloaded.

Switching ambient occlusion off saved roughly 1.5 to 2.5 ms in one rough measurement.

## Implementation

1. Measure again after NS-113. Stop here if the target is already met, and only do step 4.
2. Choose the near level by size on screen and sharpness: ants that depth of field blurs can use the crowd level.
3. If still needed: fewer AO samples or a smaller AO buffer. Compare pictures.
4. `keepFluid`: raise the ratio again after several calm seconds, only during a cut to black or a fast move, never back and forth. Do not count the restart as a slow frame.

## Files

Changed: `src/render/station3/crowd.js`, `src/look/post.js`, `src/main.js`.

## Done when

- [ ] Shot 11: at least 75 fps on average and 60 fps 1 % low, pixel ratio 1.5, seeds 21 and 130
- [ ] All other shots at least as fast as in the NS-111 table
- [ ] 5 minutes of `tools/soak.mjs`: no second below 60 fps except the restart
- [ ] Pixel ratio is back at 1.5 after an artificial dip

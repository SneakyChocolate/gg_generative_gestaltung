# NS-052 Final image: one colony, two worlds

Milestone: M6 · Category: director · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-082, NS-041, NS-106 · ⚠ NS-106

## Goal

The camera rises from the nest until it looks straight down on the colony. The wave of the metamorphosis runs back and stops in the middle: on the left the flat picture of 2024, on the right the world of today. Same ants, same roads, same moment. An ant that crosses the line changes its form.

## Context

Replaces the three plates side by side. Since stations 2 and 3 share one sim (NS-081), the comparison is not a claim any more but directly visible. It costs almost nothing, because the mask already exists (NS-082).
At the left edge of the picture lies station 1 from 2022, small, with an empty plane and flat lines: that colony died out.

## Implementation

- `morph.js`: second mode `uSplit`, a straight line through the nest instead of a circle. `w = smoothstep(−uBand, uBand, x − uSplit)`. `uSplit` moves from `−15 − uBand` to `0` in 5 s, so everything starts in today's state.
- Haze (NS-087) recedes while rising, so that station 1 becomes visible. Hide the outer ring of ground on the flat side.
- Depth of field and ambient occlusion off.
- Hold 6 s, then fade (NS-042) and new seed (NS-053).
- Nothing else: no histograms, no additional text. NS-088 has already shown the genes.
- If the roads are too faint from above: switch to the visit map (NS-051).

## Files

New: `src/director/finale.js`. Changed: `src/render/morph.js`, `src/director/path.json`.

## Done when

- [ ] A road runs visibly across the line: glowing on the left, trodden on the right
- [x] Close-up of the line: an ant crosses it and changes its form
- [ ] Understandable without explanation (test: someone who does not know the project)
- [x] Two seeds side by side: visibly different final images

## Result

The ride ends as NS-106 proposes (that ticket is still unanswered): ancestors, rise, split, 6 s hold, fade, new seed. The wave takes 5 s from the left picture edge to the nest. Left is 2024 flat with station 1 (extinct) beside it, right is today. No text.

**Files**
- New `director/finale.js`: split animation and the extinct station 1.
- `render/morph.js`: `uSplit`, `split(x)`; the now unused reverse wave is gone.
- `director/path.json`: the last two keyframes look straight down on the nest (`x` 0), event `split`, `unmorph` removed.
- Beyond the ticket list: `main.js` (wiring, haze fades out with the split), `director/camera.js` (`split` replaces `unmorph` when jumping), `director/ancestors.js` (pair hidden and the circle around it closed during the split), `render/station2.js` (nest circle is cut at the line instead of shrunk), `render/station3/index.js` (job colours on during the split).

**Deviations**
- The line starts at the picture edge, not at `−15 − uBand`, otherwise the ground left of the plate would vanish in one frame.
- `uBand` is 0.8 during the split (2.5 for the wave), so the line stays a line.
- Station 1 is a second, small copy next to the plate, run for 120 s until it has died out, charts laid flat. It is built once from the first seed and stays the same after a restart. The real station 1 is out of the picture.
- Depth of field and ambient occlusion are off through `dof` 0 in the keyframes.

**Checked** (M1 Max, Chrome with Metal)
- `tickets/img/NS-052-seed1.png`, `NS-052-seed5.png` (final image), `NS-052-line.png` (free camera, one ant from the flat side to the 3D side).
- Visible window 1728x997, buffer 2592x1495, seed 1: split transition 600 frames and hold plus fade 924 frames at 120 fps, longest 16.7 ms. No frame over 20 ms from the start of the rise to the restart. The only long frame after it is the black rebuild frame (477 ms, as before).
- Loop restart starts flat and at station 1. Keys `3`, `9`, `M`, `D` during the split, the `?debug` slider and free orbit work.
- `npm test` 35/35, `vite build` gives one `dist/index.html`; over `file://` at 1728x1117 the split appears, no errors.

**Open**
- „A road runs across the line“ is not ticked: the line goes through the nest and the roads start there, so they glow on the left and are trodden on the right, but usually no single road continues across the line away from the mound. Needs a human look.
- The 3D ants are only a few pixels from this height and much harder to see than the dots on the left. The comparison relies more on roads, food and rocks than on „same ants“.
- The station 1 charts are small; only the shape of the lines can be read.
- Test person: not done.
- The ancestors shot before the rise is still the slow part of the ride (known from NS-088).

- 25.12.2026: the 3D ants grow to 2.5 times their size while the line sweeps in (`SPLIT_SCALE` in `crowd.js`), so that the soil side reads like the flat side. State this in the README. `NS-052-seed1.png` is updated; seed 5 and the line close-up show the old size.

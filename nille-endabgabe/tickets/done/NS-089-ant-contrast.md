# NS-089 Ants stand out against food

Milestone: M5 · Category: look · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-086, NS-087

## Goal

In wide and medium views the eye finds the ants and their roads first, the food second.

## Context

Since NS-086 and NS-087 the red raspberries are more conspicuous than the ants. The colony is the subject of the work.

## Implementation

- Compare wide and medium views with `?seed=1`, before and after.
- Tone down the berries first (saturation, brightness, clearcoat), then lift the ants (rim light, gaster brightness) only if that is not enough.
- No outlines, no markers, no glow on the ants.

## Files

Changed: `src/render/station3/food.js`, if needed `src/render/station3/antMaterial.js`.

## Done when

- [x] Before/after screenshots, wide and medium, in `tickets/img/`
- [x] Berries are still recognisable as berries in close-up
- [x] No measurable GPU cost
- [ ] Philipp has approved the look

## Result

- `food.js`: drupelets darker and less orange (crimson), core darker, clearcoat 1 → 0.3 and rougher, less environment reflection, wrap light and shine-through about halved to 40–50 %. Shape and seeds unchanged.
- `antMaterial.js`: toning down the berries did not make the ants at the nest easier to find, so the gaster gets up to twice its brightness with distance (ramp over distance / ant size 4–10). No outline, marker or glow. The hero close-up looks the same; in the key 9 shot the far gasters are slightly brighter.

**Checked** (`file://` builds, Chrome with Metal, `?seed=1` and `?seed=7`, ride driven with `page.clock`, before = HEAD):

- Sheets: `tickets/img/NS-089-wide.png`, `NS-089-medium.png` (nest and road), `NS-089-closeup.png` (berries, seed 1).
- GPU, keyframe 5 paused, 1920×1080, 8 runs each, alternating: mean 5.45 ms before, 5.56 ms after; ranges 5.37–5.63 and 5.29–5.94. The difference is within the spread. Draw calls (34) and triangles unchanged.
- `npm test`: 35 of 35. `npx vite build`: only `dist/index.html`, 638 kB.

**Weak / open**

- The goal is only partly met. Berries no longer pull the eye first and the roads lead, but in the wide view the ants are a few pixels and remain barely visible. Brightness cannot fix that; it would need larger ants or a closer camera.
- Road and hero shots barely change apart from the berries.
- Dark berries read a little like cherries or dark raspberries up close, and the large foreground berry in seed 1 is still noticeable in the wide view.
- The carried drupelet in `antMaterial.js` keeps its old colour, slightly brighter than the new berries.
- Philipp's approval is open.

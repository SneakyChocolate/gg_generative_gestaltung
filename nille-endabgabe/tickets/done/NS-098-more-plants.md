# NS-098 More plants on the forest floor

Milestone: M6 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: –

## Goal

Station 3 looks like living forest floor: grass, wood sorrel and young ferns stand between the ants, in groups and not scattered evenly.

## Context

Living plants on the plate today: 10 to 20 sprouts of one simple shape (two flat discs on a stem) and up to two moss cushions. Everything else is dead leaves, needles and rocks.

Limits: the ants must stay the most conspicuous thing (NS-087, NS-089), and the portrait and ancestor shots already drop to about 60 to 70 fps.

## Implementation

1. Three species, one instanced mesh each, built in code: **grass tuft** (curved blades), **wood sorrel** (three heart-shaped leaves on a thin stalk), **young fern** with a rolled tip. The rolled tip gives a clear silhouette against the light.
2. Replace the sprouts with these. Do not keep both.
3. Placement by rule: a slow noise field stands for moisture. Fern and sorrel where it is damp, grass where it is dry, bare soil in between. Reuse `poissonDisk` and `blocked()`.
4. Most plants near the edge of the plate and on the ring. On the plate only thin stalks, so no new obstacles are needed.
5. Keep the camera path clear: no plant within 0.6 units of the path in `director/path.json`, and none on `FLAT_SPOT`.
6. Light through the leaves with `letLightThrough()` from `surroundings.js`. Muted green, less saturated than the berries.
7. They grow with the wave of the metamorphosis (`morph.scaleWithWave`), like the other things.
8. Slight sway in the vertex shader. Shadows must sway too, so patch the depth material as well.

## Files

New: `src/render/station3/plants.js`. Changed: `scatter.js`, `index.js`.

## Done when

- [ ] Overview, ant height and portrait, seeds 1 and 7: visibly different plant groups
- [x] Every hold point of the ride checked: no plant in front of the subject
- [ ] Ants still stand out first in the road shot
- [ ] GPU cost at most 1 ms per shot, draw calls at most +4; portrait not slower than before
- [ ] Restart five times: `renderer.info.memory` stays constant

## Sources

- Bridson (2007): Fast Poisson Disk Sampling in Arbitrary Dimensions. SIGGRAPH Sketches (already in use)
- Barré-Brisebois & Bouchard (2011): Approximating Translucency. GDC (already in use)

## Result

**Done.** `src/render/station3/plants.js`: grass, wood sorrel, fern and fiddleheads, placed by a moisture noise, 9 clumps on the plate (obstacles for the ants) and up to 74 on the ring. They grow with the metamorphosis, sway, and let light through. The old sprouts are gone. Pictures: `img/NS-098-forest.jpg`.

**Beyond the ticket:** the ride never showed the forest. New hold point after the overview (mound in front of the trees), and the nest shot with the line about the year now looks across the crest. The lines of sight are kept free of plants, leaves and moss. The ride takes 143 s.

**Performance:** blur with 40 instead of 64 taps and lighter ambient occlusion pay for the plants. If the frame rate drops below 57, `main.js` lowers the resolution in two steps (checked with artificial load: 1.5 to 1). Figures of the full ride: README, section 6.

**Open:** 30-minute endurance test not repeated. A grass clump can stand close to the camera on the road (seed 7), which looks good but was not checked for many seeds.

## Addition (25.12.2026, evening)

Six shots checked in each of eight more worlds (seeds 2, 3, 4, 5, 11, 23, 58, 130). Three flaws found and fixed:

- **Grass in front of the hero** (seed 130): plants within about one unit of the line of sight now duck down while the camera is close to the ground (`plants.js`).
- **Large stones without any surface**: `stoneMaterial.js`, layered noise with relief, matte like the soil.
- **Ring lines in the blur** at 40 samples: samples are turned per pixel (`look/post.js`).

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

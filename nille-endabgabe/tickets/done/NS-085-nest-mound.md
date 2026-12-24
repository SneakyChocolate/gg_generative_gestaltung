# NS-085 Nest mound

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-081

## Goal

Station 3 has a nest: a dome of needles with entrances, where ants visibly go in and out. It is the origin of the metamorphosis and the stage of the finale (NS-088).

## Context

Today the ants gather on bare ground, because the nest exists only in the sim. The preset is the red wood ant, and red wood ants really build domes of needles. Sim nest: radius 300, which is 2.25 three units.

## Implementation

- `createHeightField` adds the dome, so that ants, needles and shadows follow it without extra work.
- 3–5 entrances as dark hollows (~0.25 units wide), one of them large and facing the finale camera. Darken the vertex colour inside, no real hole needed.
- Cover: ~2,500 needles, instanced, lying tangentially with some disorder, plus crumbs. Reuse the needle geometry from `scatter.js`, vary length and colour.
- Going in and out: within 0.3 units of an entrance the ant's scale fades to 0. Rendering only, the sim stays untouched. At night most ants are home, so the mound must not turn into a black heap of 1,000 ants. If it does, hide ants that rest inside the nest radius.
- The store `nest.stock` can be shown as some seeds beside the main entrance (optional).
- Keep a flat spot of ~1 × 0.6 units in front of the main entrance for the two ants of the finale.

## Formulas

Dome: `h(r) = 0.8 · (1 − (r / 2.25)²)²` for `r < 2.25`, plus noise ±0.05.

## Files

New: `src/render/station3/nest.js`. Changed: `terrain.js`, `scatter.js`, `crowd.js`.

## Done when

- [x] Day and night screenshot: recognisable as an ant hill at first glance
- [x] Ants walk over the dome without sinking in or floating
- [x] Close-up of the main entrance holds up in the finale framing

## Result

**Done.** `src/render/station3/nest.js` (new) holds the mound shape, five entrances, the flat spot, needles, crumbs and the visibility rule for ants. `createHeightField` adds the dome, so terrain, ants and needles follow it.

**For NS-088 and NS-082:** `nest.js` exports `MAIN_ENTRANCE`, `ENTRANCES`, `FLAT_SPOT` and `flatness`. The positions are the same for every seed.

- The main entrance faces 125°, measured from +x towards +z, so towards (-0.57, +0.82) in x/z. It sits at (-0.86, 1.23), radius 0.26. The sun comes from behind the mound at an angle, so shadows fall towards the camera and the front still gets light.
- The flat spot has its centre at (-1.41, 2.01), 1 wide and 0.6 deep. Its height is constant.
- Finale camera used for the picture: 3.45 from the nest centre in the same direction, 0.2 above the flat spot, looking at distance 2.0 and height 0.16, fov 36.

**Entrances:** a shallow hollow in the height field, darkened per pixel in the soil shader (`soilMaterial.js`), because the terrain grid has only about two cells per small entrance. Needles frame the rim.

**Ants:** `antVisibility` scales each ant, based on its id, position and time of day. Ants shrink between 0.3 and 0.1 units from an entrance. By day some of the ants inside the nest radius are hidden, more towards the top. At night all but about 4 % are. Shadows use the same scaled matrix.

### Deviations

- 4,000 thinner needles plus 128 around the entrances, instead of about 2,500. With 2,500 the cover looked like coarse sticks.
- Also changed: `index.js` (adds the nest) and `soilMaterial.js` (entrances).
- 1 to 4 scatter needles per seed that lay on or near the flat spot get thickness 0. They still use their random draws, so nothing else moves.
- Seeds beside the entrance (`nest.stock`) skipped.

### Checks

Chrome with Metal, seeds 1 and 7, sim stepped from a test script. Another agent used the GPU, so timings are rough.

- [x] **Day and night:** `tickets/img/NS-085-day.png`, `NS-085-night.png`, `NS-085-overview.png` (seed 1). Seed 7 was checked too.
- [x] **Height of the ants** against the rendered terrain triangles, visible ants at six moments, in units (an ant is about 0.2 long):

| Seed | Where | Samples | Min | Median | 95 % | Max |
|---|---|---|---|---|---|---|
| 1 | dome | 1,161 | -0.005 | 0.002 | 0.006 | 0.016 |
| 1 | elsewhere | 1,707 | -0.002 | 0.001 | 0.004 | 0.011 |
| 7 | dome | 1,056 | -0.006 | 0.003 | 0.008 | 0.018 |

- [x] **Entrance:** `tickets/img/NS-085-entrance.png`. The test script placed two crowd ants on the flat spot for this picture.
- Night, seed 1: 76 of 563 ants inside the nest radius visible, by day 221 to 283 of 371 to 702.
- Largest change of an ant's scale in one tick: 0.31 (seed 1) and 0.32 (seed 7), 95 % of the changes are below 0.06.
- Seeds 1, 7, 42: obstacles identical to before, scatter needles and sprouts at the same x/z.
- `heightAt` on the dome: about 145 ns before, 180 to 190 ns now. Nest needles and crumbs: at most about 0.3 ms per frame, within the noise.
- `node --test src/sim/`: 32 of 32. `npm run build`: only `dist/index.html`, 535 kB.

### Open

- Feet stand on the soil, not on the needles, so needles cover some feet on the dome.
- The fastest ants shrink within about four ticks at an entrance. Not judged in a video.
- Many ants shrink on the open dome instead of at an entrance, because the sim lets them walk anywhere inside the nest.
- The terrain casts no shadow (NS-043), so the mound's shadow comes only from its needles and crumbs.
- There is no night lighting, so the night picture is lit like the day.

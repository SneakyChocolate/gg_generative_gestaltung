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

- [ ] Day and night screenshot: recognisable as an ant hill at first glance
- [ ] Ants walk over the dome without sinking in or floating
- [ ] Close-up of the main entrance holds up in the finale framing

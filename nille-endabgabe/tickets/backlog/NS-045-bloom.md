# NS-045 Bloom, subtle

Milestone: M5 · Category: look · Priority: P2 · Size: S · Assignee: agent · Depends on: NS-044

## Goal

Only the brightest highlights (sun on cuticle, wet spots) bloom slightly. Nobody should consciously notice the bloom.

## Context

"Slight bloom" is explicitly allowed, but only as support. If it looks like an effect, it is too strong. Starting values from `../ant-studio/index.html`: `UnrealBloomPass(res, 0.12, 0.35, 0.95)`.

## Implementation

- `UnrealBloomPass(new Vector2(w/2, h/2), strength, radius, threshold)` between bokeh and output. Half resolution saves performance and is not noticeable with bloom.
- Starting values: `strength 0.12`, `radius 0.35`, `threshold 0.95`.
- Active only in station 3 (`enabled` set by the director, like DoF).
- A/B toggle in the `perf.js` toggles.

## Formulas

`UnrealBloomPass`: brightness above `threshold` is extracted, blurred over a mip chain (5 levels) and added with `strength`. `radius` blends the levels.

## Done when

- [ ] A/B screenshot on/off: difference visible only at the highlights
- [ ] Philipp decides whether it stays (note this in the result)

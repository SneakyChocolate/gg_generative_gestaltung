# NS-041 Camera director: ride with hold points

Milestone: M5 · Category: director · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-009

## Goal

A fixed, calm camera ride through all stations with hold points. The keyframes are set with the mouse in debug mode and saved as JSON, not typed in code.

## Context

`../../ha5/camera-path.js` can do almost all of this: save checkpoints from the current camera pose (`add()`), localStorage, Catmull-Rom for position, slerp for orientation, export as `camera-path.json`. Hold times and metadata per keyframe are missing.
Drama (concept): overview → station 1 (plane + diagrams) → station 2 → station 3 portrait of the hero ant → pulling back to the group → up, all three from above → fade → new seed. The sketch `../demo.html` has a first version (`keys`).
Rule: calm camera when a lot happens. Moving camera when little happens.

## Implementation

- Copy `camera-path.js` to `src/director/camera.js` and extend it. Keyframe:
  `{ position, quaternion, travel, hold, station, subtitle, focus, dof }`
  - `focus`: `'hero'`, `'s1'`, `'s2'`, `'s3'` or a point → target for depth of field (NS-044)
  - `dof`: 0–1, aperture open/closed
- Timeline: per keyframe first `travel`, then `hold`. During `travel`, `u` runs from `i` to `i+1` with `smoothstep` easing. This way the camera stops softly at each keyframe.
- Position: `CatmullRomCurve3(points, false, 'centripetal').getPoint(u / (n − 1))`. `getPoint` parametrizes by index, so `u = i` lands exactly on point i. Orientation: `quaternion.slerpQuaternions`.
- Portrait keyframe with `focus: 'hero'`: position relative to the hero instead of absolute (offset in hero space), because the hero moves. Model: `../../ha5/follow-cam.js`.
- Debug keys: `D` orbit on/off, `C` add keyframe from current pose, `1–9` jump, `P` pause, `E` JSON to clipboard. The JSON lives in `src/director/path.json` and is the source in the build.

## Files

New: `src/director/camera.js`, `src/director/path.json`. Changed: `src/main.js`.

## Done when

- [ ] Whole ride runs endlessly without jerks at the transitions
- [ ] Portrait follows the running hero calmly (no jitter, smoothing via exponential lerp)
- [ ] Video of the complete ride (`tools/record.mjs`)

## Sources

- Centripetal Catmull-Rom: Yuksel, Schaefer, Keyser 2011, *Parameterization and applications of Catmull-Rom curves*, CAD 43(7)

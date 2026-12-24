# NS-041 Camera director: ride with hold points

Milestone: M5 · Category: director · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-081

## Goal

One continuous, calm camera ride without a cut, from flat circles down to ant height and back up again. The keyframes are set with the mouse in debug mode and saved as JSON, not typed in code.

## Context

`../../ha5/camera-path.js` can do almost all of this: save checkpoints from the current camera pose (`add()`), localStorage, Catmull-Rom for position, slerp for orientation, export as `camera-path.json`. Hold times and metadata per keyframe are missing.
Sequence (as of 24.12.2026, replaces the order in the concept). Durations are starting values, total ~2 min:

| # | Shot | Duration | What happens |
|---|---|---|---|
| 1 | Station 1, oblique, then the diagrams | 25 s | 2022: the colony dies out, the lines drop. The colony of station 2 fast-forwards out of view (NS-053) |
| 2 | Station 2, straight from above | 15 s | 2024: roads |
| 3 | Metamorphosis, camera still, then sinking | 10 s | NS-082 |
| 4 | Along a road, just above the ground | 20 s | near ants pass the lens, a berry shrinks (NS-083, NS-086) |
| 5 | Approach and portrait of the hero ant | 15 s | full studio model (NS-039) |
| 6 | Hero walks on, camera arrives at the nest | 15 s | mound, coming and going (NS-085) |
| 7 | Ancestor and descendant | 10 s | NS-088 |
| 8 | Rise, straight from above, wave runs back halfway | 12 s | NS-052, then fade and new seed |

The sketch `../demo.html` has a first version (`keys`).
Rule: calm camera when a lot happens. Moving camera when little happens.

## Notes from the implementation so far (24.12.2026)

- The tree trunks (NS-087) leave only about ±40° open towards +z. Check every low and far keyframe against them.
- Press `?debug` for the wave slider (NS-082). The descent in the second half of the wave belongs to this ticket.
- The default camera is far away and hazy, so it is no reference for the look.
- Before NS-044 and NS-045: measure the frame time on the presentation laptop. The GPU budget for 120 Hz is tight.

## Implementation

- Copy `camera-path.js` to `src/director/camera.js` and extend it. Keyframe:
  `{ position, quaternion, fov, travel, hold, subtitle, focus, dof, event }`
  - `focus`: `'hero'`, `'nest'`, `'ancestors'` or a point → target for depth of field (NS-044)
  - `dof`: 0–1, aperture open/closed
  - `fov`: 50 for overviews, ~28 near the ground. Long focal length and little distance look like macro photography
  - `event`: starts something on arrival (`morph`, `chooseHero`, `buildAncestors`, `split`)
- Road shot: the path cannot be fixed, because the roads differ every time. Trace the strongest road in the pheromone field from the nest outwards (steepest ascent in 60-unit steps, smoothed) and move along it. If there is no road, take the direction of the nearest food.
- Camera height near the ground always at least `heightAt + 0.15`, and keep clear of rocks and leaves.
- Timeline: per keyframe first `travel`, then `hold`. During `travel`, `u` runs from `i` to `i+1` with `smoothstep` easing. This way the camera stops softly at each keyframe.
- Position: `CatmullRomCurve3(points, false, 'centripetal').getPoint(u / (n − 1))`. `getPoint` parametrizes by index, so `u = i` lands exactly on point i. Orientation: `quaternion.slerpQuaternions`.
- Portrait keyframe with `focus: 'hero'`: position relative to the hero instead of absolute (offset in hero space), because the hero moves. Model: `../../ha5/follow-cam.js`.
- Debug keys: `D` orbit on/off, `C` add keyframe from current pose, `1–9` jump, `P` pause, `E` JSON to clipboard. The JSON lives in `src/director/path.json` and is the source in the build.

## Files

New: `src/director/camera.js`, `src/director/path.json`. Changed: `src/main.js`.

## Done when

- [ ] Whole ride runs endlessly without jerks at the transitions
- [ ] 5 different seeds: road shot always shows ants, camera never inside the ground or an object
- [ ] Portrait follows the running hero calmly (no jitter, smoothing via exponential lerp)
- [ ] Video of the complete ride (`tools/record.mjs`)

## Sources

- Centripetal Catmull-Rom: Yuksel, Schaefer, Keyser 2011, *Parameterization and applications of Catmull-Rom curves*, CAD 43(7)

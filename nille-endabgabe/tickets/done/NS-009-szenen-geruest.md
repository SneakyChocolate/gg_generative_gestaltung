# NS-009 Scene scaffold: three stations and fixed tick

Milestone: M1 · Category: infra · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-003

## Goal

`main.js` builds three station areas, holds three sim instances and drives them with a fixed tick. Renderers dock via a small interface.

## Context

The sketch `../demo.html` shows layout and camera view. It had no fixed tick; the sim ran at the frame rate. At 120 Hz it therefore ran twice as fast.

## Implementation

- Three placeholder areas 30×30 at `X = -40, 0, 40` (see CONTEXT.md), dark ground below them at `y = -3`.
- `const stations = [{ sim, renderer }, …]`. Renderer interface: `create(scene, sim, origin)` → `{ update(alpha, time) }`. Until the real renderers exist: a placeholder that shows agents as points.
- Loop with accumulator: `acc += frameDt; while (acc >= dt && steps < 4) { alle sims.step(); acc -= dt; steps++ }`, then `renderer.update(acc / dt, time)` for interpolation.
- Temporary camera: OrbitControls on station 2 (until NS-041).

## Files

Changed: `src/main.js`. New: `src/render/placeholder.js`.

## Done when

- [x] Three areas visible, points move on each of them
- [x] Sim speed is equal at 60 Hz and 120 Hz (Chrome DevTools → Rendering → Frame rate limit, or compare `tick` after 10 s ≈ 300)
- [x] Tab in background and back: no jump of thousands of ticks (maximum 4 steps per frame)

## Sources

- Glenn Fiedler, *Fix Your Timestep!* https://gafferongames.com/post/fix_your_timestep/

## Result

**Files:** `src/main.js` (changed), `src/render/placeholder.js` (new).

- Three areas 30×30 at `X = -40, 0, 40` (`MeshBasicMaterial`, `toneMapped: false`), dark ground 400×400 at `y = -3`.
- `stations = [{ sim, renderer }]` with `createSim(PARAMS.s1|s2|s3, seed)`. Renderer interface `create(scene, sim, origin)` → `{ update(alpha, time) }`.
- Placeholder: one `THREE.Points` per station with a buffer of `capacity` size, `setDrawRange(0, count)`, sim coordinates used directly as `(x, 0, y)` and object scale `30/4000`.
- Accumulator loop with `SIM_HZ = 30`, at most 4 steps per frame, `update(acc / dt, time)`. OrbitControls targeting station 2.

**Check:**
- `node tools/record.mjs 8 videos/check.mp4`, contact sheet reviewed: three areas visible, the point clouds spread out from the nest on all three stations. No console errors. Video deleted afterwards.
- Playwright script (scratchpad, not in repo): `requestAnimationFrame` forced to a fixed rate via `setTimeout`, `tick` measured over 10 s:
  - 30 Hz (28.8 fps): 299 ticks
  - 60 Hz (59.8 fps): 299 ticks
  - 120 Hz (111 fps): 300 ticks
- Background tab simulated by a 10 s stall of `requestAnimationFrame`: 19 ticks in 10.5 s, at most 4 steps in one frame, so no catching up.

**Deviations:**
- In addition to the loop limit `steps < 4`, `frameDt` is capped at `4·dt`. Otherwise a huge accumulator would remain after a pause, and the sim would then keep catching up at four times the speed for minutes.
- `alpha` is not used by the placeholder yet: it shows the current positions. The real renderers do the interpolation (because of swap-remove, via `id` or the movement data, not via indices).

**Open:**
- All three sims get the same seed. Since `PARAMS.s2` and `PARAMS.s3` are currently identical, stations 2 and 3 currently run identically.
- On station 1 (50 agents) the points are barely visible from the start camera. The camera is temporary anyway (NS-041).

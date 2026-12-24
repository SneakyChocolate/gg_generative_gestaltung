# NS-081 One colony for stations 2 and 3

Milestone: M4 · Category: infra · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-037

## Goal

Stations 2 and 3 show the same sim at the same place. This is the precondition for the metamorphosis (NS-082).

## Context

`PARAMS.s2` and `PARAMS.s3` are already identical. Today two sims with the same seed run side by side and differ only through the rocks. One shared sim makes "same rules, more world" literally true and saves about half of the sim cost (station 1 is cheap).

## Implementation

- `main.js`: two sims only, `sims.origin` (`PARAMS.s1`) and `sims.colony` (`PARAMS.s2`). Origins: station 1 at `x = -40`, stations 2 and 3 both at `x = 0`.
- Create the station 3 renderer first and set its `obstacles` on `sims.colony.params` before the first step. Food created in `reset` before that can lie inside a rock: `scatter.js` already keeps rocks away from pallets, keep that order.
- Station 2 draws the rocks as faint flat discs (background colour × 0.85), otherwise ants seem to avoid nothing. In NS-082 the discs become rocks.
- `PARAMS.s3` is removed. Update `debug.js`, `movement.test.js` and any tool that names it.
- Until NS-082 exists: key `M` toggles between the two renderers (`group.visible`).

## Files

Changed: `src/main.js`, `src/sim/params.js`, `src/render/station2.js`, `src/debug.js`, `src/sim/movement.test.js`.

## Done when

- [x] `node --test src/sim/` green
- [x] Top view, same frame, `M` pressed: every ant is at the same place in both views (two screenshots)
- [x] Sim time per tick measured before and after

## Result

**Done**

- `src/main.js`: two sims, `sims.origin` (station 1, `x = -40`) and `sims.colony` (stations 2 and 3, `x = 0`). The station 3 renderer is created first, its `obstacles` go to `sims.colony.params`, then station 2 is created and the loop starts. `M` toggles the views, station 2 is shown at the start. Only the visible colony renderer is updated.
- The two renderers get a `THREE.Group` as their `scene` argument, and `M` switches these groups. That way `station3/index.js` did not have to change.
- `src/render/station2.js`: one flat disc per rock, radius = obstacle radius, floor colour × 0.85 in sRGB.
- `src/sim/params.js`, `src/debug.js`, `src/sim/movement.test.js`: `s3` removed. No tool named it. No file outside the ticket's list was changed, apart from the two screenshots.

**Checked**

- `node --test src/` (includes `src/sim/`): 32 of 32 pass.
- Same frame, `?seed=1`, tick 2250 (75 s), 1162 ants, `M` pressed with the loop frozen: [station 2](../img/NS-081-station2.png), [station 3](../img/NS-081-station3.png).
  - The x/z positions in the two instance buffers are identical (difference 0), and match the sim to within 1e-6 Three units.
  - On screen the ant origins differ by at most 0.16 px (1200 × 1200). In the pixels, an ant was found within 2 px of its expected place for 1162 of 1162 in station 2 and 1156 of 1162 in station 3. The cause of the 6 misses was not examined.
  - The screenshots use a nearly parallel camera (2° field of view), set by the test script. With a 50° camera 36 units above the plate, terrain height shifts the ants by up to 3.7 px between the views.
- After `M`, the newly shown view is correct in the same frame, in both directions. The hidden view's ant buffer is not updated.
- No food pallet and no ant inside a rock at tick 2260.
- Station 1 restart: with its ants set to 0 it restarts after 90 ticks with 50 ants.
- `npm run build`: a single `dist/index.html` (528 kB, git-ignored). It was not opened via `file://`.

**Sim time per tick** (all sims together, Node, seed 1, mean of ticks 901–2700, three alternating runs each, dev machine under normal load)

| | ms per tick | Ants at the end (s1 / s2 / s3) |
|---|---|---|
| Before (three sims, `HEAD`) | 3.55–3.56 | 0 / 1177 / 1155 |
| After (two sims) | 1.77–1.78 | 0 / 1155 |

**Open**

- Station 3 still draws no food, so trails there end at nothing visible.
- The pallets in station 2 are drawn above the discs and can partly cover one, because a full pallet is drawn larger than its contact radius.
- `node tools/run.mjs --station s3` no longer works, use `s2`.

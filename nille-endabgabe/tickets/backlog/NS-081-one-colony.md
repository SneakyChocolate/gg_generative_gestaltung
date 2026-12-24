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

- [ ] `node --test src/sim/` green
- [ ] Top view, same frame, `M` pressed: every ant is at the same place in both views (two screenshots)
- [ ] Sim time per tick measured before and after

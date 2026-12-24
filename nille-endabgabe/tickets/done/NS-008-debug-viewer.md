# NS-008 Debug viewer with controls

Milestone: M1 · Category: infra · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-006

## Goal

A plain 2D view of a sim with controls for all parameters, to see rules and balancing quickly without the whole 3D scene.

## Context

Not part of the submission. A tool for the whole project time: every rule change is looked at here first.

## Implementation

- `debug.html` (second Vite entry point) + `src/debug.js`.
- Canvas 2D, 800×800. Field as `ImageData`: blue, white, green additive on a dark background. Agents as 2-px dots in job colour. Nest and pallets as circles.
- `lil-gui` from `three/addons/libs/lil-gui.module.min.js`: choose station (s1/s2/s3), seed, speed (1×/4×/16× = `stepMany`), pause, all numbers from `PARAMS[station]` as controls. Control values go live into the `params` object.
- Top line: day, population, stock, ms per tick.
- Key `R`: reset with new seed. `?seed=` as in NS-002.
- Current control values as JSON to the clipboard (button "Params kopieren" (copy params)), so that good values can be moved into `params.js`.

## Files

New: `debug.html`, `src/debug.js`. Changed: `vite.config.js` (second entry point only in dev, not in build).

## Done when

- [x] `http://localhost:5173/debug.html` shows s2, roads form
- [x] Controls for `tau`, `SA`, `SO`, `DRUNK_K` take effect immediately
- [x] Screenshot after 60 s in the result

## Result

Files:

- new `debug.html`: info line and canvas 800×800.
- new `src/debug.js`: field as `ImageData` (256×256, upscaled, blue/white/green additive, gain 4), pallets as green dots (empty: grey), nest as circle, agents as 2-px dots in job colour. lil-gui with station, seed, speed 1×/4×/16×, pause, "Params kopieren" (copy params) and a folder with all numbers (and the `scoutsCarry` switch) from the station params; nested values (`tau`, `weights`, `genes`) as subfolders. The viewer works on `structuredClone(PARAMS[station])`, so that controls do not leak through the arrays shared with other stations. Changing station rebuilds sim and controls.
- new `tickets/img/NS-008-60s.png`: screenshot after 60 s.

Open: `npm run dev`, then `http://localhost:5173/debug.html` (optional `?seed=1`). Key `R` = reset with new seed. Real-time clock as in `main.js` (accumulator, max. 4 steps per frame), speed multiplies the steps via `stepMany`.

Checked (Playwright with system Chrome, `?seed=1`):

- Recording 70 s with `tools/record.mjs`, contact sheet viewed: after ~17 s white roads from the nest to several pallets, from ~30 s a branched blue-white network. No console errors.
- After 60 s: `Population 500, Vorrat 102, ~1,2 ms/Tick`. The stock is the same as in the headless run from NS-006.

![Debug viewer after 60 s](../img/NS-008-60s.png)

- Controls, each set via lil-gui input, canvas compared before/after (mean and spread of brightness):
  - `tau` all set to 0.2: after 1 s the field is gone (mean 29.3 → 17.7, spread 26.3 → 8.8).
  - `SA` = 0: within 5 s straight, short trails instead of loops (spread 23.6 → 20.2).
  - `SO` = 0: trails break into short pieces (spread 18.3 → 15.9).
  - `DRUNK_K` = 1.4: strongly kinked, short trails (visible after 5 s).
- "Params kopieren" (copy params): JSON from the clipboard has all 20 keys (`SA 0.5`, `tau [4, 4, 8]`).
- Station change to s1: population 50. After `SA = 1.234` in s2, switching to s1 and back, `SA` is back at 0.5, so the params do not leak.
- `R` with focus on the canvas: seed 1 → 2497780561, `t` jumps to 0.
- `npx vite build`: `dist/` contains only `index.html`, without lil-gui and without viewer.

Deviations / open:

- `vite.config.js` not changed. Vite serves `debug.html` in the dev server anyway, and the build by default only takes `index.html`. A second entry in the config would first have pulled the viewer into the build.
- "Tag" (day) shows `–` until NS-012 provides `sim.clock.day`. Next to it is the sim time in seconds.
- The control range is generically `0 … max(4 × Startwert, 1)`, whole numbers from 10 in steps of one. `capacity`, `worldSize`, `fieldN` and `startCount` only take effect after a reset (change seed or `R`).
- `R` has no effect while a lil-gui input field (or the station dropdown) has focus.
- Agents as 2-px dots in royal blue on blue roads are hard to see. For balancing this is enough; otherwise a brighter colour for the viewer later.

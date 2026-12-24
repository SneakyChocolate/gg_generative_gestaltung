# NS-053 Restart with new seed and warm-up

Milestone: M6 · Category: director · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-042

## Goal

After the final image: fade, then everything starts again from the beginning with a new seed. When the camera reaches station 2, roads are already visible there.

## Context

Task: "An identical sequence every time is not wanted." Concept: "Then crossfade, new seed, everything starts over and runs differently each time."
Problem: roads need ~1 min of sim time, and the shift in the genes needs about 33 days (200 s) to become visible in NS-088. That is far too long for a black screen.
Solution: station 1 comes first and lasts 25 s. During this time the colony is out of view and runs at 8× speed. The black phase only has to cover the rebuild.

## Implementation

- `onBlack()` (NS-042): new seed (as in NS-002), all sims `reset(seed)`, rebuild terrain/scatter of station 3 (dispose old geometries and textures `dispose()`!), clear the diagrams.
- Fast-forward: as long as the director shows station 1, `sims.colony` runs 8 steps per tick instead of 1, spread evenly over the frames (measured ~1 ms per step, so ~2 ms per frame at 120 Hz). Back to 1× before the camera leaves station 1.
- The colony must be out of the picture or in the dark during the fast-forward.
- Show the seed small in a corner? → ask Philipp. Default: no, console only.

## Files

Changed: `src/director/overlay.js`, `src/main.js`, station 3 build (rebuild function).

## Done when

- [x] 5 runs in a row: each time different terrain, different roads
- [x] `renderer.info.memory.geometries` and `.textures` after 5 runs the same as after one (no leak)
- [x] Black phase ≤ 2 s
- [x] On arrival at station 2: day ≥ 30, roads visible, ≥ 60 fps during the fast-forward

## Result

At the black frame `restart()` (main.js) draws a new seed (console only), resets both sims, builds station 3 new, sets the obstacles, refreshes the station 2 rocks, hands the new world to the director, renders everything once from above (compile and upload under black), then disposes the old station 3. Building before disposing keeps the 31 shader programs alive. The same warm render runs on first load.

Fast-forward: while the ride shows station 1 (keyframes 1–2), the colony runs at 12× up to day 32, then 1×. Stations 2 and 3 are hidden during that time. This applies to the first load too.

Deviation: 12× with a day-32 cap instead of 8×. The station 1 shot lasts 17 s, not 25 s (the travel of keyframe 1 is skipped at start and after the jump), so 8× would arrive at about day 24.

Files: `src/main.js`, `src/render/station3/index.js` (`dispose`, `group`). Beyond the ticket list: `src/director/camera.js` (`world`, `setWorld`, `atStation1`; `overlay.js` did not need a change), `src/render/station2.js` (`reset`).

Measured in headless Chrome with Metal over `file://`, 1440×810, on a probe build that exposes renderer, sims and director on `window`. Restarts were triggered by jumping to the last keyframe, plus one full ride without jumps.

| | |
|---|---|
| Black phase (veil ≥ 0.99), 5 restarts | 717–783 ms, including a 483–550 ms rebuild frame |
| Frames over 25 ms around a restart | only the rebuild frame, at full black |
| `renderer.info.memory` after restarts 1 and 5 | 31 geometries, 11 textures (31 programs), same as on load |
| fps during fast-forward | 60 (vsync limit), longest frame 16.8 ms |
| Day on arrival at station 2 | 33.7 in 6 runs (32.2 when the camera leaves station 1) |
| Station 1 diagrams after restart | 0 days of history |

`npm test` 35/35, `vite build` gives one `dist/index.html`, no console errors. Contact sheet of 5 runs (station 2 on arrival, station 3 overview): `tickets/img/NS-053-runs.png`.

Open:
- Not measured on the presentation laptop or at 120 Hz. The black phase grows with the rebuild time of that machine.
- One 33 ms frame when the camera leaves station 1 and stations 2 and 3 come back (seen once in the full ride).
- Below about 8 fps the fast-forward would not reach day 30 in time.

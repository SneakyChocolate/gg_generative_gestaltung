# NS-061 Build submission ZIP and test on a foreign machine

Milestone: M7 · Category: infra · Priority: P0 · Size: S · Assignee: agent + human · Depends on: NS-054

## Goal

A ZIP < 100 MB that runs on a foreign machine by double-click. Done by 07.02.2027, submission 08.02.2027, 10:00.

## Implementation

1. `npm run build` → `dist/index.html`.
2. `tools/pack.mjs`: ZIP with `index.html` (build), `README.md` (NS-062) with its image folder `readme/`, optional `video.mp4` (recording, if the scene does not run on the test machine), `quellcode/` (`src/`, `tools/`, `package.json`, without `node_modules`).
3. Check size < 100 MB.
4. **Human:** unzip the ZIP on a second machine (ideally Windows), open `index.html` in Chrome. Note the result. Only Chrome is supported (decided 24.12.2026), Firefox and Safari are not tested.

## Done when

- [x] ZIP < 100 MB
- [ ] Tested on a foreign machine (machine, browser, result in the ticket)
- [ ] Submitted (date, time)

## Result

`node tools/pack.mjs` builds and writes `natural-selection.zip` (0.6 MB, ignored by git): `index.html`, `README.md`, `readme/`, `quellcode/` (`src/`, `tools/`, `index.html`, `debug.html`, `vite.config.js`, `package.json`, `package-lock.json`). The extra files beyond the ticket list are needed to build the sources. `video.mp4` is included only if it exists in the project root; none was made.

**Checked:** unpacked copy builds with `vite build` and passes 38/38 tests (with the project's `node_modules`, no fresh install). The built page was not opened from the unpacked ZIP; it is the same file that the soak test ran.

**30-minute test** (25.12.2026, after NS-090 to 092, M1 Max, fullscreen): 180 samples all visible, 14 restarts, mean 107.9 fps, minimum 10 s 74.1, minimum 1 s 62.0, longest frame 42 ms outside the black restart (499 ms), no errors, geometries and textures stable, heap not growing. Slowest shots: hero 62.5, world 67.3, ancestors 67.5 fps. NS-054 before: 106.8 / 74.9 / 57.6.

**Open (human):** unzip on a second machine, open `index.html` in Chrome, submit. Rebuild the ZIP after any later change. If a video fallback is wanted, record `video.mp4` first.

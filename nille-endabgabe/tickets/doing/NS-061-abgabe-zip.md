# NS-061 Build submission ZIP and test on a foreign machine

Milestone: M7 · Category: infra · Priority: P0 · Size: S · Assignee: agent + human · Depends on: NS-054, NS-125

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

`node tools/pack.mjs` builds and writes `natural-selection.zip` (ignored by git): `index.html`, `README.md`, `readme/`, `quellcode/` (`src/`, `tools/`, `index.html`, `debug.html`, `vite.config.js`, `package.json`, `package-lock.json`), `video.mp4`. The extra files beyond the ticket list are needed to build the sources.

**Video (26.12.2026):** one full ride, seed 21, 1920×1080, 137 s, 80 MB.

**Checked (26.12.2026):** `npm test` 53/53 and `vite build` pass in the project. The unpacked ZIP was not built or opened again; `index.html` in it is the current build.

**5-minute run** (26.12.2026, M1 Max, window 1728 × 996): mean 115 fps, worst second 74 without restarts, 2 restarts, no errors. The talk is at most 5 minutes, so the 30-minute test was not repeated.

**Known:** in some worlds (seed 7 among them) the chosen ant climbs onto the nest early and the portrait is cut short.

**Open (human):** unzip on a second machine, open `index.html` in Chrome, submit. Rebuild the ZIP after any later change.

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

- [ ] ZIP < 100 MB
- [ ] Tested on a foreign machine (machine, browser, result in the ticket)
- [ ] Submitted (date, time)

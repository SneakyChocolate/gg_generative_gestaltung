# NS-125 Feature freeze, new video and new ZIP

Milestone: M8 · Category: infra · Priority: P0 · Size: M · Assignee: agent + human · Depends on: NS-111 to NS-124 (done or dropped)

## Goal

From 31.01.2027 on nothing changes except bugs, and the package matches the final state.

## Context

README, talk notes, `video.mp4` and the ZIP describe the state of 26.12.2026. Every M8 ticket makes a part of them outdated. Tickets that are not accepted by 31.01. are dropped, not finished in a hurry.

## Implementation

1. `npm test`, build, 5 minutes of `tools/soak.mjs`, `tools/shots.mjs` for the four seeds.
2. Watch full rides with five random seeds. Choose the seed for the talk again: the sim has changed, so 21 may no longer be the best.
3. Record the video again. Mind the limit: the ZIP must stay below 100 MB and is now about 80 MB, nearly all of it video.
4. Update README (rules, tables, performance, stills, sources) and `ressources/vortrag.md` (times, figures, seed).
5. `node tools/pack.mjs`, unpack into an empty folder, open `index.html` from there.
6. Then continue with NS-061, NS-062 and NS-109.

## Files

Changed: `README.md`, `readme/`, `ressources/vortrag.md`, `video.mp4`, `tickets/BOARD.md`.

## Done when

- [ ] All checks from step 1 pass, figures in the ticket
- [ ] Five random seeds watched without a visible fault
- [ ] The unpacked ZIP runs and is below 100 MB
- [ ] Final state committed and tagged

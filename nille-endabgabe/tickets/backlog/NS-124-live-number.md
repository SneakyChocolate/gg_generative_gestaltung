# NS-124 Subtitle shows how many ants live now ⚠

Milestone: M8 · Category: director · Priority: P2 · Size: S · Assignee: agent + human · Depends on: NS-116

## Goal

The audience sees that the number of ants is a result and not a setting.

## Context

The subtitles “50 Entities” and “500 Entities” describe the versions of 2022 and 2024. The colony on screen usually has fewer ants, so the text can look wrong.

⚠ **Decision for the author.** Suggestion: leave the two historical subtitles alone and add the live number only to station 3, for example “Heute · Three.js · 312 Ameisen”.

## Implementation

1. Fill the number in `director.subtitle` from `sim.agents.count`.
2. `overlay.js` fades the whole text whenever it changes. Take the number once per shot, otherwise the subtitle blinks all the time.
3. Handle one ant and an extinct colony.

## Files

Changed: `src/director/camera.js`, `path.json`.

## Done when

- [ ] Decision noted in the ticket
- [ ] Number matches the sim at the start of the shot, no blinking (video)
- [ ] Text fits on one line at 1280 × 720

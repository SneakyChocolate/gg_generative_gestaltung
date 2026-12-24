# NS-042 Subtitles and fades

Milestone: M5 · Category: director · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-041

## Goal

One unobtrusive subtitle per station. At the end of the ride, a fade to black that hides the restart (NS-053).

## Context

Subtitles per concept:

- Station 1: „2022 · JavaScript · 50 Entities“
- Station 2: „2024 · Java · multithreaded · 500 Entities“
- Station 3: „Heute · Three.js · 3D“ (finalize the text with Philipp). Appears only when the wave of the metamorphosis has passed, so that nothing distracts from it
- Finale: „Tag 1“ and „Tag N“ (NS-088)

The number of entities may be live (current population) if it stays calm.

## Implementation

- `src/director/overlay.js`: one `<div>` bottom center, text from the current keyframe (`subtitle`). Change: fade-out 0.4 s, swap text, fade-in 0.6 s (CSS `transition`).
- Font: a single, restrained one, small caps or mono with letter-spacing `0.08em`. Choose with Philipp, default `ui-monospace`.
- Fade: full-screen black `<div>`, `opacity` 0 → 1 over 1.5 s, callback `onBlack()`, then 1 → 0.
- The notes from the sketch do **not** go into the submission.

## Files

New: `src/director/overlay.js`. Changed: `src/director/camera.js`, `index.html` (CSS).

## Done when

- [x] Subtitles change in sync with the stations
- [x] Fade at the end without flicker

## Result

One subtitle bottom centre (`ui-monospace`), 0.4 s out, 0.6 s in. It changes halfway through a camera travel and shows nothing while the metamorphosis wave runs. At the end of the ride the screen goes black over 1.5 s, holds 0.2 s, the ride jumps to keyframe 1, `onBlack()` is called, and it fades in over 1.5 s. The 8 s travel back to station 1 is no longer shown. The fade follows the ride clock, not a CSS transition, so `P` and `D` cannot leave it out of step. In the free camera both layers are off.

Files: `src/director/overlay.js` (new), `src/director/camera.js`, `index.html`. Beyond the ticket list: `src/main.js` (wiring, empty `onBlack()` for NS-053) and `src/director/path.json` (station 2 wording now includes „multithreaded“).

Checked over `file://` in Chrome with a Playwright clock, seed 1: subtitle texts over one loop; veil value on every change over two loops goes 0 → 1 → 0 with no reversal (largest step 0.011); keys `1` and `D` and `?debug` leave no overlay; no console errors. `npm test` 35/35, `vite build` gives one `dist/index.html`. Contact sheet: `tickets/img/NS-042-states.png`.

Open:
- Font and station 3 wording still to be chosen with Philipp.
- Station 3 text disappears for road end, hero and mound and comes back at keyframe 10, as `path.json` had it.
- No new seed at black until NS-053: the station 2 colony runs on, station 1 is whatever state it is in.
- The loop is 121 s.


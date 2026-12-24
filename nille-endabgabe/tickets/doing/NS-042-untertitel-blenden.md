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

- [ ] Subtitles change in sync with the stations
- [ ] Fade at the end without flicker

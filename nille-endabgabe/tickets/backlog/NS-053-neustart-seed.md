# NS-053 Restart with new seed and warm-up

Milestone: M6 · Category: director · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-042

## Goal

After the final image: fade, then everything starts again from the beginning with a new seed. When the camera reaches station 2, roads are already visible there.

## Context

Task: "An identical sequence every time is not wanted." Concept: "Then crossfade, new seed, everything starts over and runs differently each time."
Problem: roads need ~1 min of sim time. Therefore a warm-up runs during the black phase (`stepMany`), spread over several frames so the image does not freeze.

## Implementation

- `onBlack()` (NS-042): new seed (as in NS-002), all sims `reset(seed)`, rebuild terrain/scatter of station 3 (dispose old geometries and textures `dispose()`!), clear the diagrams.
- Warm-up: `WARMUP_SECONDS = 45` per sim (s1: 0, so station 1 starts at day 0 and the die-off is visible). At most `200` ticks per frame, until done. Only then fade in.
- Show the seed small in a corner? → ask Philipp. Default: no, console only.

## Files

Changed: `src/director/overlay.js`, `src/main.js`, station 3 build (rebuild function).

## Done when

- [ ] 5 runs in a row: each time different terrain, different roads
- [ ] `renderer.info.memory.geometries` and `.textures` after 5 runs the same as after one (no leak)
- [ ] Black phase ≤ 4 s

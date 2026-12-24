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

- [ ] 5 runs in a row: each time different terrain, different roads
- [ ] `renderer.info.memory.geometries` and `.textures` after 5 runs the same as after one (no leak)
- [ ] Black phase ≤ 2 s
- [ ] On arrival at station 2: day ≥ 30, roads visible, ≥ 60 fps during the fast-forward

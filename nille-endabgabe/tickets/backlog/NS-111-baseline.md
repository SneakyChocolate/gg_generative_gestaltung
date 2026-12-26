# NS-111 Safety commit and one measuring script

Milestone: M8 · Category: infra · Priority: P0 · Size: S · Assignee: agent + human · Depends on: –

## Goal

The current state is safe in git, and one command measures every later ticket the same way.

## Context

On 26.12.2026 about 45 entries were uncommitted, among them files that exist nowhere else (`venation.js`, `stoneMaterial.js`, `vortrag.md`). The audit of that day used throwaway scripts. Its figures are the baseline for all M8 tickets.

M1 Max, window 1728 × 996 at device scale 2, seed 21, colony stepped 5,760 ticks ahead, ride paused at the shot, vsync on, pixel ratio 1.5:

| Shot (index in `path.json`) | fps | 1 % low | Triangles per frame |
|---|---|---|---|
| 5 nest mound | 107 | 85 | 6.5 M |
| 7 road | 104 | 85 | 6.1 M |
| 8 portrait | 97 | 82 | 6.7 M |
| 11 ancestor and descendant | 66 | 51 | 9.5 M |

CPU time stays below 4 ms, so the GPU is the limit. Each value is one short run.

## Implementation

1. **Human:** agree to the commit. `video.mp4` (80 MB) stays out of git: add it to `.gitignore`.
2. `tools/shots.mjs <seed>`: opens `dist/index.html?soak&seed=…` in Chrome as `tools/soak.mjs` does, steps the colony ahead, uses `director.jump` and `director.paused`, and prints fps, 1 % low, triangles, draw calls and pixel ratio per shot.
3. Option for screenshots of shots 5, 8 and 11. Comparison seeds for all of M8: **7, 21, 58, 130**. Seed 58 is nearly empty, seed 130 is overcrowded.
4. Option for overlap in the sim: share of ants outside the nest, by day, whose neighbour lies inside the ellipse 29 × 15 units (touching) or half of it (deep). Count ants near entrances and food separately.

## Files

New: `tools/shots.mjs`. Changed: `.gitignore`.

## Done when

- [ ] Working tree is clean, `video.mp4` is ignored
- [ ] The script reproduces the table within normal spread; three runs per shot, spread noted
- [ ] Runs in about a minute per seed
- [ ] Screenshots of the four seeds are stored as the “before” set

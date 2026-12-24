# NS-022 Station 2: ants, nest, food

Milestone: M3 · Category: render-s2 · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-021

## Goal

The stants of the s2 sim appear as flat circles in their job colors on the field, plus nest and pallets.

## Context

Original colors: porter `royalblue`, vision scout `green`, speed scout `palegreen`, nest `sienna` (radius 300), pallets green. Station 2 should look denser and more structured than station 1, but still flat.

## Implementation

- `InstancedMesh(CircleGeometry(r, 12), MeshBasicMaterial({ toneMapped: false }), capacity)`, `r` = 14 sim units · S.
- Per frame: for `i < count` matrix (position, lying flat: `rotation.x = −π/2`) and `setColorAt` by job. `mesh.count = sim.agents.count`.
- Interpolate positions between two ticks: store previous `x, y` per agent, map by `id`, or simpler: leave out interpolation if it does not stutter at 30 Hz sim. Try without it first.
- Carrying porters get a small bright dot (food) on top: second InstancedMesh, only for `carrying = 1`.
- Nest: `CircleGeometry` sienna. Pallets: circles, size ∝ `amount / 20`, empty ones hidden.

## Files

Changed: `src/render/station2.js`.

## Done when

- [x] 500 ants visible in three colors, carriers recognizable
- [x] One draw call for all ants (plus one for carriers), checked with `renderer.info.render.calls`
- [x] Short video with `tools/record.mjs` of station 2

## Result

**File:** `src/render/station2.js`, in the same renderer as NS-021.

**Implementation:**
- Ants: `InstancedMesh(CircleGeometry(14·S, 12))`. The circles are already laid flat in the geometry (`rotateX(−π/2)`), each instance only gets a translation. `setColorAt` by job (royalblue, green, palegreen), `count = sim.agents.count`. The arrays are read fresh from `sim.agents` in every update.
- Carriers: second `InstancedMesh`, white dot (r = 6) above every agent with `carrying = 1`.
- Nest: filled circle in sienna, r = 300. Pallets: one `InstancedMesh` in `#22ff22` (color and radius 30 from `Pallet.java` in the original), scaled by `amount / 20`. Empty pallets do not enter the instance list.
- Layers: ground 0, grid 0.01, nest 0.02, pallets 0.03, ants 0.04, carriers 0.05. With the default camera there is no visible z-fighting.
- Without interpolation: per tick an agent moves at most ~0.03 units, at r = 0.105. Nothing stuttered in the video; on real 120 Hz hardware this is not yet checked.

**Checked:**
- `renderer.info.render.calls` with station 2 alone: 4 without ants (ground, grid, nest, pallets), 5 with 500 ants without carriers, 6 with 500 ants and 101 carriers. That means: one call for all ants, one for the carriers.
- Top view after 60 s (energy and night off in the script): 500 ants, jobs 167/177/156, clearly distinguishable in three colors. Carriers are recognizable as blue circles with a white core.
- Video: `node tools/record.mjs 65 …/s2.mp4` from the main app. Station 2 is visible in the middle, with ants, nest, pallets and trails. Deleted afterwards.

**Open:**
- Vision scouts (`green`) have little contrast on the green original background. This is faithful to the original, but should be looked at in review.
- The app video currently shows that the WIP sim dies out (NS-011) and throws `process is not defined` (`src/sim/food.js:88`). Once that is fixed, the video should be re-recorded.

Addendum (review, 2026-12-21): Checked with the final NS-016 presets in a real app run (`?seed=1`, 60 s): roads form star-shaped from the nest, no page errors. Open for NS-046: with `foodFar = 90` the light-green pallets dominate the picture.

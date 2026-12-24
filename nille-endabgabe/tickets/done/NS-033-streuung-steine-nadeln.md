# NS-033 Scatter: stones, needles, plants

Milestone: M4 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-031

## Goal

The ground gets scale and life: stones, pine needles and a few seedlings, distributed naturally and different for each seed.

## Context

From an ant's point of view a pebble is a rock and a needle is a tree trunk. The needles in particular make it immediately clear that this is forest floor, and they are cheap (instancing).
`poissonDisk(width, height, minDist, random, tries)` and rock generation are in `../../ha5/noise.js` and `../../ha5/rocks.js`.

## Implementation

- **Stones** (8–14): positions via Poisson disk (`minDist = 3`), distance ≥ 2 from the nest and from pallets (convert sim positions via `S`). Geometry as in `ha5/rocks.js`: `IcosahedronGeometry(r, 2)` → move vertices along the normal with `fbm3` → `y` × 0.6 → `mergeVertices` → `computeVertexNormals`. Gray-brown, `roughness 0.9`. Half sunk: `y = heightAt − 0.3·r`.
- **Needles** (~3000): one `InstancedMesh` of `CylinderGeometry(0.006, 0.006, 0.35, 4)`, lying flat, random yaw, slight tilt from `normalAt`. Color per instance between `#7a4a24` (old) and `#a8743a` (fresh). Evenly distributed with clusters (density ∝ `0.5 + 0.5·noise2`).
- **Seedlings** (P2, 10–20): two small leaves on a stalk, Poisson `minDist = 2`.
- The stones go to the sim as obstacles (NS-034): export `obstacles = [{ x, y, r }]` in sim coordinates.

## Formulas

Bridson: background grid with cell size `r/√2`, up to `k` candidates in the ring `[r, 2r]` around active points.

## Files

New: `src/render/station3/scatter.js`. Changed: `src/render/station3/index.js` (or wherever station 3 is assembled).

## Done when

- [x] Two seeds → different distribution
- [x] Needles = 1 draw call
- [x] Nothing lies on the nest or pallets
- [x] Screenshot overview + close-up

## Sources

- Bridson 2007, *Fast Poisson Disk Sampling in Arbitrary Dimensions*, SIGGRAPH Sketches

## Result

**Files:** new `src/render/station3/scatter.js`. Changed: `src/render/station3/index.js` (hook in the scatter, `obstacles` on the return object).

**API for NS-034:** `station3.create(scene, sim, origin, seed).obstacles` is an array `[{ x, y, r }]` in **sim coordinates** (origin at station center, `r` = radius of the stone in sim units, approx. 33–113). It is fixed once the renderer is built and depends only on the seed and the start pallets. Example seed 1: `{ x: 385, y: 647, r: 92 }`. Internally: `createScatter(sim, field, seed)` → `{ group, rocks, obstacles }`.

**Implementation:**
- Stones: Bridson Poisson (`minDist = 3`) on 27×27 (not on the edge), 8–14 pieces, radius 0.25–0.85. Geometry as in ha5 (`fbm3` along the normal, `y·0.6`, `mergeVertices`, `computeVertexNormals`), all stones merged into **one** mesh. Sit at `heightAt − 0.3·r`.
- Needles: 3000, one `InstancedMesh`. Density ∝ `noise2²` (frequency 0.3), which gives real clusters. Color per instance between `#7a4a24` and `#a8743a`, length ±20%.
- Seedlings (P2): stalk + two leaves as one `InstancedMesh`, Poisson `minDist = 2`, 10–20 pieces.

**Deviations:**
- Distance to pallets: measured **stone center → pallet center ≥ 2**, and to the nest **edge → edge ≥ 2**. s3 has 91 pallets. With "edge → edge ≥ 2" only 2–8 spots remained depending on the seed, fewer than the required 8. Measured values: nest gap ≥ 2.5, nearest pallet ≥ 2.04.
- Needle thickness `0.012` instead of `0.006`: at 0.006 the needles were invisible from the overview and, up close, looked like wire. Reasoning from real proportions: a pine needle is ≈ 1 mm thick, a forest ant ≈ 8 mm = 0.2 units, so ≈ 0.025 diameter. The 4 segments even match biology, since pine needles are four-sided.
- The needle tilt does not come from `normalAt`, but from the heights at both ends. The needle thus rests on two points and does not sink into the crumbs.
- Stones `IcosahedronGeometry(r, 3)` instead of detail 2, because with detail 2 they looked like smooth spheres (≤ 14 × 1280 triangles).

**Checked** (Playwright script, SwiftShader, seeds 1 and 2, pallets/nest shown as markers):
- Seed 1: 8 stones, 16 seedlings. Seed 2: 12 stones, 11 seedlings. Distribution visibly different from above.
- Needles: `renderer.info` shows 1 draw call with only the needle mesh visible.
- 0 of 3000 needles on nest or pallet (checked via instance matrices), no stone closer than stated above, no seedlings on nest or pallets (top view).
- Station 3 build complete (terrain + scatter): 53–63 ms.
- Image: `img/NS-033-uebersicht-nah.png` (top: overview, bottom: close-up with stone, needles, seedling).

**Open:**
- Regrowing pallets (`food.js`, `farPosition`) may later land on a stone. NS-034 should check `farPosition` against `obstacles`.
- The sim is built in `main.js` before the renderer. NS-034 must attach `obstacles` to `sim.params` after the build (or change the order).
- Stones look somewhat bluish under the temporary light (hemisphere sky). NS-043 will fix this.

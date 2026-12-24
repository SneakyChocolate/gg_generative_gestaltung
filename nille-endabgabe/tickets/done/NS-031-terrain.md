# NS-031 Terrain: height function and mesh

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-009

## Goal

Station 3 stands on a piece of soil with natural relief, different for each seed. A function `heightAt(x, z)` returns the ground height at any time, so ants and objects sit exactly on the surface.

## Context

Concept: “Ground made of soil, terrain with height relief, no paper, no canvas.” The scale is that of an ant: the relief is crumbs, hollows and small hills, not mountains. The amplitude is small against the area (30×30), but large against an ant (~0.2 long).
Noise functions are in `../../ha5/noise.js` (`fbm3`, `erodedFbm`, `noise2`). Mesh construction from `heightAt` in `../../ha5/terrain.js` serves as the model, without the water parts (caustics, absorption).

## Implementation

- `src/render/station3/terrain.js`: `createHeightField(seed)` → `heightAt(x, z)` in local station coordinates (`x, z ∈ [−15, 15]`).
- Domain warping (formula) for organic shapes, plus one finely resolved octave for crumbs.
- Seed: add the offset `(ox, oz)` from the seed to the noise input.
- Mesh: `PlaneGeometry(30, 30, 256, 256)` → `rotateX(−π/2)` → `y = heightAt` → `computeVertexNormals()`. Let the edges fall to `y = −0.5` (`smoothstep` over the last 1.5 units), so the station reads as an island.
- `normalAt(x, z)` via central difference (formula), needed by NS-037.

## Formulas

- Domain warping after Quilez: `q = (fbm(p), fbm(p + (5.2, 1.3)))`, `h = A · fbm(p + 4·q)`. Start values: `p = (x, z)·0.12`, `A = 0.8`.
- Crumbs: `h += 0.04 · noise2(x·3.5, z·3.5)`.
- Normal: `n = normalize(−(h(x+e,z) − h(x−e,z))/(2e), 1, −(h(x,z+e) − h(x,z−e))/(2e))`, `e = 0.05`.

## Files

New: `src/render/station3/terrain.js`, `src/render/station3/noise.js` (copy from ha5 with source attribution). Changed: `src/main.js`.

## Done when

- [x] Two seeds → visibly different relief (two screenshots)
- [x] A small cube at `heightAt(x, z)` sits exactly on the surface at 10 random points
- [x] Mesh build < 100 ms

## Sources

- Inigo Quilez, *Domain Warping*: https://iquilezles.org/articles/warp/
- Inigo Quilez, *fBM*: https://iquilezles.org/articles/fbm/

## Result

**Files:** new `src/render/station3/noise.js` (partial copy from ha5: `smoothstep`, `mulberry32`, `noise2`, `noise3`, `fbm3`, `poissonDisk`), `src/render/station3/terrain.js`, `src/render/station3/index.js`. Changed: `src/main.js` (station 3 uses `station3.create(scene, sim, origin, seed)` instead of the placeholder surface + `placeholder.js`; `STATION_SIZE` and the import of `placeholder.js` were removed as a result; the file itself remains).

**API:**
- `createHeightField(seed)` → `{ heightAt(x, z), normalAt(x, z, target?) }`. Both work in **local station coordinates in Three units**, `x, z ∈ [−15, 15]`, result `y` relative to the station origin. From sim coordinates: `heightAt(x·S, y·S)`.
- `createTerrainMesh(heightAt, material)` → `Mesh` (256² segments, `receiveShadow = true`).
- `station3/index.js`: `create(scene, sim, origin, seed)` → `{ update(alpha, time) }`. The fourth parameter `seed` is new, because the sim does not store its seed and the renderer must not touch `sim.rng`.
- Relief: domain warping after Quilez with 4-octave fBm from `noise2`, centered on 0.5, `p = (x, z)·0.12`, `A = 0.8`, crumbs `0.04·noise2(3.5·x, 3.5·z)`, edge via `smoothstep` over the last 1.5 units down to `y = −0.5`. Heights roughly ±0.3.
- The placeholder ants (dots) sat at `heightAt + 0.03`. The crowd (NS-035/036/037) has since replaced them in `index.js`. A temporary light (sun `#ffd9a8`, 3, 20° elevation, plus hemisphere; values from NS-043) hangs in `index.js` so the relief is visible. NS-043 replaces it.

**Checked** (Playwright script in scratchpad, SwiftShader, modules loaded directly from the Vite dev server):
- Seeds 1 and 2 show visibly different relief: `img/NS-031-seeds-1-2.png`.
- 10 cubes (0.15) at random points at `heightAt(x, z)`: the raycast onto the mesh deviates by at most 0.0017 (mean 0.0009), i.e. under 1% of an ant length. Close-ups show the underside resting on the ground, not floating.
- Mesh build (66,049 vertices): 21–24 ms over 5 runs (< 100 ms).
- Main page `?seed=1` loads without errors; station 3 appears as a brown island.

**Open:** food is not yet drawn in station 3 (no ticket for it here). The edge falls off via `max(|x|, |z|)`, so a diagonal edge forms at the corners. This is not noticeable in the overview.

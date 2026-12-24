# NS-038 Pheromone trails in the ground

Milestone: M4 · Category: look · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-032, NS-021

## Goal

The roads from station 2 also exist in station 3, but realistically: as darker, trampled paths in the soil, not as colored paint.

## Context

Real pheromones are invisible. Real ant roads are still visible, because the ground there is trampled and bare. This is the translation of the 2022 pheromone circles into the “real world” (concept: “the pheromone circles become real trails on the earth”).
The hook and the uniform `uTrail` are prepared in NS-032. The field-to-texture conversion exists in NS-021.

## Implementation

- Own `DataTexture` from the s3 field (white + blue summed, green separate), `LinearFilter`, update at most 10× per second (trails change slowly).
- In the fragment shader of the ground: world position → UV of the station, `t = smoothstep(0.05, 0.6, trail)`:
  - `diffuseColor.rgb *= 1.0 − 0.35·t` (darker, damp)
  - `roughnessFactor *= 1.0 − 0.25·t` (slightly glossier)
- Green food marker: look open. Default: invisible.
- Optional (P2): stylized variant as a toggle `?trails=stylized` with the color of station 2, to compare both versions.

## Files

Changed: `src/render/station3/soilMaterial.js`, `src/render/station3/index.js`.

## Done when

- [x] After ~1 min, paths between nest and food are visible in the ground
- [x] Paths lie exactly under the walking ants (alignment checked)
- [x] Screenshot before/after

## Result

**Files:** changed `src/render/station3/soilMaterial.js` (shader effect), `src/render/station3/index.js` (`createTrailTexture`, upload at most every 0.1 s via `update(alpha, time)`).

**Implementation:**
- `DataTexture` 256² RGBA from `sim.field`: R = saturated(blue + white), G = saturated(green), `LinearFilter`. The saturation is the same as in NS-021 (`1 − exp(−3·v)`, as a table with 1024 steps). Without it most path cells after 60 s were below 0.3 and almost vanished after the `smoothstep`. Texel row = `gy`, not mirrored, matching `vTrailUv = position.xz / 30 + 0.5`.
- Shader after `roughnessmap_fragment`: `t = smoothstep(0.05, 0.6, trail)`, `diffuseColor *= 1 − 0.65·t`, `roughnessFactor *= 1 − 0.25·t`. After `normal_fragment_maps` comes `normal = mix(normal, nonPerturbedNormal, 0.8·t)`: on the path the crumbs disappear, and the ground looks trampled and smooth.
- The green food marker lies in G, but is invisible (default per ticket).

**Deviations:**
- Darkening **0.65 instead of 0.35**. Measured: 0.35 linear means only about 12% less brightness on screen against dark ground. In raking light it disappeared in the relief (pixel comparison with and without the trail texture: difference present, not visible to the eye).
- In addition, the smoothing of the normals (see above). Viewed against the light at an angle, the paths therefore shine slightly, they look “bare” rather than just dark.
- `?trails=stylized` (P2) not implemented.

**Checked** (Playwright, SwiftShader, seed 2):
- Before/after from above, without ants, 0 s vs. 60 s (1800 ticks): `img/NS-038-vorher-nachher-60s.png`. After 60 s the star of paths from the nest to the pallets is visible in the ground. That the arms end at pallets is shown by the trail texture itself as an image (G channel at the arm ends).
- Alignment, two tests: (1) an asymmetric L of deposits was written into the empty field at sim `(1000…1800, 1000)` and `(1000, 1000…1800)`, plus red markers at `(x·S, heightAt, y·S)`. Each dark spot lies centered under its marker, on both axes, i.e. not mirrored. (2) After 60 s sim, the same top view with and without crowd ants: the ant column lies exactly on the dark, smooth band.
- Cost: `update()` of station 3 including trail upload 0.2–0.3 ms median (CPU, 1046 agents). The upload runs at most 10× per second. The GPU cost (one 256² texture upload, one extra texture lookup in the ground shader) cannot be meaningfully measured with SwiftShader.

**Open:**
- Readability depends on the light (NS-043). With the temporary raking light the paths are subtly visible in the overview and clearly visible in close-up.
- Idea, not implemented: real ant roads are free of litter. Hiding needles that lie on strong paths (the needles' vertex shader reads `uTrail`) would make the paths clearer and more realistic.

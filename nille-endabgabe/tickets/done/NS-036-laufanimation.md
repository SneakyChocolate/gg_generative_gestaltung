# NS-036 Walk animation: tripod gait in the vertex shader

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-035, NS-108

## Goal

Hundreds of ants walk visibly on their legs without their feet sliding over the ground. Resting ants stand still. Everything runs on the GPU, in one draw call.

## Context

Insects walk in the **tripod gait:** two triangles of legs alternate. Group A = L1, R2, L3, group B = R1, L2, R3, offset by half a period. Read in NS-108.
To stop the feet sliding, the phase depends on the **distance covered** (`odometer` from the sim), not on time.
The geometry has `aLimb` and `aPivot` (NS-035).

## Implementation

- `InstancedBufferAttribute aPhase` (float per instance), set every frame.
- `MeshStandardMaterial` + `onBeforeCompile`, in the vertex shader after `#include <begin_vertex>`:
  - For legs: rotation about the y-axis through `aPivot` with angle `α`, then lifting (formulas).
  - For antennae: small wobble `0.15·sin(uTime·6 + aPhase·0.3 + aLimb)`.
  - Body: unchanged.
- Rotate the normals along (same rotation on `objectNormal`).
- Set `customProgramCacheKey`.

Params: `STRIDE = 0.6` (step length in body lengths), `SWING = 0.35 rad`, `LIFT = 0.08` (body lengths).

## Formulas

- Phase: `φ = 2π · odometer · S / (STRIDE · antLength)`, with `S` = sim→Three factor.
- Per leg: `φ_l = φ + (l ∈ {L1, R2, L3} ? 0 : π)`.
- Swing: `α = side · SWING · sin(φ_l)`, `side = −1` left, `+1` right. Check the sign so that the foot moves toward +x when `sin(φ_l) > 0`. Test with a still image.
- Lift only in the forward-swing phase: `lift = LIFT · max(0, cos(φ_l)) · |p − aPivot| / legLength`. The foot lifts more than the hip.

## Files

New: `src/render/station3/antMaterial.js`, `src/render/station3/crowd.js`.

## Done when

- [x] Video: ants walk, groups A/B visibly in opposite phase
- [x] Standing ant (speed 0) does not move its legs
- [ ] Feet do not visibly slide (close-up video, played at 0.5×)
- [x] Still 1 draw call for the crowd

## Sources

- Wilson 1966, *Insect Walking*, Annual Review of Entomology 11
- Wikipedia: Gait (Hexapod) https://en.wikipedia.org/wiki/Gait#Hexapod
- three.js `InstancedBufferAttribute`, `onBeforeCompile`

## Result

**Files**

- New: `src/render/station3/antMaterial.js`
  - `createAntMaterial()`: `MeshStandardMaterial` with vertex colors and `onBeforeCompile`.
  - The legs rotate about the y-axis through `aPivot` and lift during the forward swing. The normals rotate along; this happens after `beginnormal_vertex`, because three transforms the normals before `begin_vertex`. The antennae wobble with `uTime`.
  - `customProgramCacheKey` is set.
- New: `src/render/station3/crowd.js`
  - `createCrowd(sim, heightAt)` returns `{ mesh, update(time) }`.
  - One `InstancedMesh` with `capacity` instances and `frustumCulled = false`. Each instance has `aPhase`, computed from `odometer`.
  - The instances are only reset on a new sim tick. `uTime` is set in every frame.
  - The position is `(x·S, heightAt, y·S)` and `rotation.y = −heading`. Alignment to the terrain normal is still missing (NS-037).
- Changed: `src/render/station3/index.js`, minimal. The placeholder dots and their constants are removed, the crowd stands on `heightAt`, and `update(alpha, time)` calls `crowd.update(time)`.
- Changed: `antGeometry.js` (NS-035), front and rear feet at x = ±0.38.

**Verification** with Playwright scripts in scratchpad that load the modules via the Vite server. Image: `tickets/img/NS-036-laufanimation.png`.

- **Sign** (top of the image): top view at φ = 0, π/2, π, 3π/2. The test view colors group A (L1, R2, L3) yellow and group B cyan. At φ = π/2 all yellow feet point toward +x (toward the head), all cyan ones backward. At 3π/2 it is the other way round. The sign `side = −1` for the left side is therefore correct.
- **Walking, A/B in opposite phase:**
  - 28 ticks rendered at 90 sim units/s and assembled into a 15 fps video (0.5×).
  - Plus a video of the real s3 crowd in close-up. I viewed the videos as frame strips and deleted them afterward.
  - The two triangles lift and swing alternately.
  - Middle of the image: s3 crowd on the terrain.
- **Standing ant:** a second ant has a constant `odometer`. In the difference image of two frames (tick 3 and tick 20) only its antennae differ; the legs stay the same.
- **Draw calls:** a scene with only the crowd (704 ants after 600 ticks of s3) gives `renderer.info.render.calls = 1`. Station 3 via `index.js` with 590 ants needs 5 calls for everything in view. The full app (`?seed=1`) runs without console errors.
- **Sliding, only partly met.** At the bottom of the image is a side view of the strip 0 < y < 0.004, 120 sub-steps overlaid, right legs red, green, blue. Each footprint is a narrow spot rather than a line. The residual movement while standing is about 0.06 body lengths (≈ 0.013 units at 0.2 length).
  - With the sine swing this is unavoidable, because the sine speed is not constant and the front and rear feet describe an arc around the coxa.
  - From station distance it is not visible. In an extreme close-up the feet slide slightly.
  - Removing it entirely would only be possible with a different swing profile (sawtooth instead of sine), i.e. a different formula from the ticket.

**Deviations**

- **`SWING = 0.55` instead of 0.35.**
  - With 0.35 a foot sweeps only ~0.18 body lengths while standing, while the body advances 0.3 (STRIDE/2). The feet then slide ~0.13 body lengths per step.
  - For no slipping the following must hold: `sin(SWING) · Fußabstand seitlich (0.25) ≈ STRIDE / 4`. Calculated, the minimum is at 0.55.
- **`STRIDE = 0.6` and `LIFT = 0.08`** as in the ticket.
- **Length:** `ANT_LENGTH = 0.2 · gSize` is already in `crowd.js`, because the phase needs the same length as the scaling. Otherwise large ants slide. NS-037 can adopt the value.
- **Phase:** `aPhase` is stored modulo 20π. This keeps the phase exact in float32, and the antenna wobble `0.3·aPhase` does not jump (0.3 · 20π = 6π).

**Open**

- **NS-108 is still pending.** To check are `SWING` (0.55 rad), `LIFT` (0.08 body lengths) and `STRIDE` (0.6 body lengths). `STRIDE` ↔ `SWING` ↔ lateral foot distance (`FOOT_Z` in `antGeometry.js`) are coupled. Whoever changes one value must adjust the others (condition above).
- Phase and position jump at the 30 Hz sim rate. Fast speed scouts take ~10 steps/s, so a good 2 rad of phase per tick. For smooth 120 Hz, position and `odometer` would need to be interpolated with `alpha`. This is not done, because the other stations do not interpolate either.
- Shadows (NS-043): the standard depth shader does not know the leg motion. Correct shadows need a `customDepthMaterial` with the same patch.

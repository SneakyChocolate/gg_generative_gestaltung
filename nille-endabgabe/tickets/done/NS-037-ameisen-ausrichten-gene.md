# NS-037 Ants on the terrain, genes visible

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-031, NS-036

## Goal

The agents of the s3 sim stand as ants on the relief, adjusted to the slope. Their genes are visible: size and job.

## Context

Concept: “Make genes visible in the picture, e.g. via hue and size. Then the selection is visible even without a diagram.” And: “The job colors from the original become color accents on the ant model in station 3 (e.g. a gaster tint). This keeps it visible that these are the same beings.”
Job colors: porter `royalblue`, vision scout `green`, speed scout `palegreen`.

## Implementation

- Per agent and frame: position `(X_3 + x·S, heightAt, y·S)`, basis from terrain normal and heading (formulas), `Matrix4.makeBasis(fwd, up, side)`, scale `antLength · gSize`.
- Instance attribute `aTint` (vec3): job color. In the shader only on `aPart == 2` (gaster): `color = mix(color, aTint, 0.35)`.
- Carrying porters: a small food-crumb instance mesh in front of the mandibles.
- Choose `antLength` so that an ant is ~0.2 units long (starting value, to be agreed with Philipp in the picture).
- `frustumCulled = false` or set a bounding sphere on the station. Otherwise instances disappear at the edge.

## Formulas

- `up = normalAt(x, z)`
- `f = (cos h, 0, sin h)`, projected onto the tangent plane: `fwd = normalize(f − (f·up)·up)`
- `side = normalize(fwd × up)` (right-hand rule: points to +z when fwd = +x and up = +y → check, and swap the order if needed so that left = −z stays)

## Files

Changed: `src/render/station3/crowd.js`, `src/render/station3/antMaterial.js`.

## Done when

- [x] Ants tilt with slopes, no legs in the ground
- [x] Jobs distinguishable in the overview, but subtle (screenshot)
- [x] 500 ants, 1 draw call, fps measurement in the result

## Result

**Files**

- `src/render/station3/crowd.js`
  - For each agent, `heightAt` is sampled at five points: center and ±0.08 in x and z.
  - From these the normal (central differences) and from that the basis per the formulas: `side = fwd × up`. Calculated: with fwd = +x and up = +y, `side` points to +z, so left = −z stays.
  - The matrix is built with `makeBasis(fwd, up, side)` and scaled by `0.2 · gSize`, i.e. with the same length as the gait phase.
  - New instance attributes `aTint` (job color) and `aCarry` (`carrying`).
  - `terrain.js` now has `normalAt`. `index.js`, however, only gives the crowd `heightAt`, and both files are currently being worked on in parallel on the ground. So `crowd.js` computes the normal itself.
- `src/render/station3/antMaterial.js`
  - Gaster (`aPart == 2`): `vColor = mix(vColor, aTint, 0.35)` after `color_vertex`.
  - Crumb (`aPart == 5`): collapses to a point when `aCarry < 0.5`.
- `src/render/station3/antGeometry.js` (not named in the ticket)
  - The food crumb is built into the ant geometry as part `aPart = 5` in front of the head (ellipsoid at x = 0.45, color `#d8cc8a`).
  - A separate crumb instance mesh, as the ticket suggested, would be a second draw call. This keeps the crowd at one.
  - The ant now has 656 triangles instead of 620. Without load the 36 crumb triangles are degenerate.

**Deviation: height.** The ant does not stand on `heightAt(Mitte)`, but on `max(Mitte, (vorn + hinten)/2, (links + rechts)/2)`. This needs no additional lookups. In hollows this halves the legs sunk into the ground (numbers below).

**Verification** with Playwright scripts in scratchpad (`ns037.mjs`, `ns037b.mjs`, `ns037fps.mjs`). Image: `tickets/img/NS-037-ameisen-hang-jobs.png`.

- **Slope, numerical.** s3, seed 7, 900 ticks, 917 ants. Measured are the six foot points of each instance matrix against `heightAt`, in body lengths.

  | | Median | p95 | Max |
  |---|---|---|---|
  | Tilt | 9° | 21° | 33° |
  | Foot in the ground (lowest foot per ant) | 0.003 | 0.024 | 0.05 |
  | same, but with mid height only | 0.012 | 0.057 | 0.10 |

  Body points (gaster bottom and rear, mesosoma, head) always lie at least 0.06 body lengths above the ground.
- **Slope, image** (top of the image): test ant at the steepest point inside (39°). The terrain is cut off at the line of the near feet.
  - Left: side view uphill. The body lies parallel to the slope, the feet on the cut edge.
  - Right: view from behind across the slope. The ant is tilted sideways, the feet stand on both sides.
  - The crumb in front of the head is visible.
- **Jobs** (bottom of the image, about 4 units apart): royalblue, green and palegreen are clearly distinguishable.
  - From station distance (~14 units) the ants are only a few pixels in size. Blue and green are then recognizable as a tint, light and dark green only faintly. That is subtle.
  - Up close, 0.35 looks strong, because the gaster is almost black and so shows almost only the job color. For a more restrained look, lower `GASTER_TINT` in `antMaterial.js`.
- **Draw calls:** a scene with only the crowd gives `renderer.info.render.calls = 1`. Station 3 has 5 calls with the crowd and 4 without it.
- **fps:** Chrome with GPU (Apple M1 Max), 1920×1080, pixel ratio 1.5, station 3 view, without vsync, each measured for 8 s.
  - With 514 ants: 499 fps, 2.0 ms per frame.
  - Without the crowd: 982 fps, 1.0 ms per frame.
- **CPU:** `crowd.update` with 1250 ants costs 1.0 ms per sim tick (mean of 100 ticks, SwiftShader Chrome). It only runs on a new tick, i.e. 30 times per second. Almost all of the time goes into the five `heightAt` calls.
- The full app (`?seed=1`) runs without console errors.

**Open**

- If the gaster tint (0.35) and the crumb color are to change, agree with Philipp on the picture.
- `odometer` measures the 2D distance. On a 30° slope the actual path is ~15% longer, and there the feet slide slightly. From station distance this is not visible.
- As soon as `index.js` is free, `crowd.js` can take the normal from `normalAt` in `terrain.js`. The step size (0.08 instead of 0.05) and the height rule above must then stay the same.
- Shadows (NS-043) need a `customDepthMaterial` with the same patch, otherwise the hidden crumb also casts a shadow.

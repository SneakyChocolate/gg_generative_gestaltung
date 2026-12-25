# NS-044 Postprocessing and depth of field

Milestone: M5 · Category: look · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-041, NS-043

## Goal

In station 3, a depth of field separates the main figure from the crowd, as in real macro photography. At stations 1 and 2 it is off.

## Context

Concept: "Hierarchy: 1 main figure, 3–5 secondary figures, then the crowd. The crowd is blurred, small or desaturated." Lecturer feedback: few effects, done well: depth of field, slight bloom, light/shadow.
The macro look comes from a very shallow depth of field: only a few millimeters are sharp, so here a fraction of an ant length.
Dolly shots with a fixed aperture look artificial: let `dof` change slowly together with the distance.
Finished chain in `../ant-studio/index.html` from line 138: `EffectComposer` with a `HalfFloatType` render target (`samples: 4`), `RenderPass` → `BokehPass({ focus: 4, aperture: 0.004, maxblur: 0.008 })` → `UnrealBloomPass` → `OutputPass`. The values there apply to a different scene size and must be re-tuned.

## Implementation

- `src/look/post.js`: composer as in ant-studio, without the film pass (deliberately few effects). **With** ambient occlusion (`GTAOPass`, half resolution): without it ants and rocks seem to float. Only active near the ground. `composer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`.
- **Trap:** with a composer, tone mapping happens in the `OutputPass` for the whole picture and `toneMapped: false` has no effect. Royalblue would change. So use an own final pass: `mix(sRGB(color), sRGB(AgX(color)), uFilmic)`. `uFilmic = 0` for stations 1 and 2, rises to 1 during the metamorphosis (NS-082).
- In the final image (NS-052) flat and filmic are visible together. Check whether the flat half looks muddy, and if so compensate its colours beforehand.
- Focus per frame: `bokeh.uniforms.focus.value = camera.position.distanceTo(focusTarget)`, with `focusTarget` from the keyframe (NS-041: `'hero'` → `hero.target`).
- Aperture: `aperture = dof · APERTURE_MAX`, with `dof` smoothly interpolated by the director. At `dof = 0` deactivate the pass (`enabled = false`), which saves performance at stations 1/2.

## Formulas

- BokehPass simplified: `blur = clamp((depth − focus) · aperture, −maxblur, maxblur)`.
- For understanding (thin lens): circle of confusion `c = A · f · |S₂ − S₁| / (S₂ · (S₁ − f))`. Small focus distance `S₁` (macro) → large `c` → strongly blurred background. That is why the same aperture looks stronger in the portrait than in the overview. This is intended.

## Files

New: `src/look/post.js`. Changed: `src/main.js`.

## Done when

- [x] Portrait: head of the hero ant sharp, crowd behind it soft (screenshot)
- [x] Stations 1/2: no blur, pass deactivated, colours pixel-identical to rendering without composer
- [x] Cost measured, fps ≥ 60 at pixelRatio 1.5

## Sources

- three.js example `webgl_postprocessing_dof`
- Circle of confusion: https://en.wikipedia.org/wiki/Circle_of_confusion

## Result

Depth of field, ambient occlusion and slight bloom run in station 3. Stations 1 and 2 are rendered straight to the screen.

**Files:** new `src/look/post.js`; `src/main.js`; `src/director/camera.js` (beyond the ticket list: `dof` and `focusPoint`, which only the director can interpolate). `path.json` unchanged: a numeric `focus` on an anchored keyframe is read relative to the anchor, so `[0,0,0]` on the road shot is the road point.

**Deviations**
- No `EffectComposer`, `OutputPass` or `uFilmic`. The scene target is flagged `isXRRenderTarget` (three 0.160 internals; recheck on an update), so three tone maps and encodes per material as on screen. Flat colours, the soil mix and the height fog need no special case.
- One geometry pass. `BokehPass` and `GTAOPass` would each draw the scene again with an override material, which ignores leg animation and the wave. GTAO reads the shared depth texture; the blur is an own 64-tap gather with per-tap rejection (no halo around the sharp ant).
- Blur grows with `1 - focus / depth`, not `depth - focus`: with the linear form the wide shots would blur more than the portrait.
- The effects start only after the wave has finished and fade in over 1 s.
- AO fades out between 1.5 and 5 units above the ground.

**Checked** (M1 Max, Chrome with Metal, seed 1 unless noted)
- Pixel comparison with frozen loop, 2400×1350: station 1, station 2, half wave, road, portrait: 0 or a few pixels differ between direct rendering and the chain at strength ~0, the same as between two direct renders.
- `tickets/img/NS-044-portrait.png`, `NS-044-road.png`: top without, bottom with.
- Visible full-screen window, CSS 1728×996 (browser bar still there), pixelRatio 1.5, buffer 2592×1494, two alternating runs:

| fps (1% low) | descend | road | portrait | walk-on | nest |
|---|---|---|---|---|---|
| without | 120 (97) | 120 (96) | 120 (97) | 120 (96) | 120 (97) |
| with | 107–109 (88–93) | 110 (93) | 82–83 (71–72) | 95–96 (76–80) | 104–106 (88) |

- GPU ms per frame, frozen frame forced with `readPixels` (80 frames), without → with: descend 6.2 → 10.4, road 4.5 → 10.9, portrait 7.3 → 15.8, nest 5.4 → 11.4. AO is about 4 ms of it in the portrait. The per-pass timer queries (F overlay) overlap on Metal and add up to far more than the frame.
- Full ride from load: apart from the known black rebuild frame (492 ms) and station 1 frames, one 24 ms frame on the road; none where the effects start.
- 4 restarts: 32 geometries, 30 textures, 46 programs after each.
- Hero death in the portrait: `dof` and focus distance change smoothly. `?debug` orbit, `D`, `F` overlay with ao/dof/bloom switches, resize: no console errors. `npm test` 35/35, `vite build` gives one `dist/index.html`, run over `file://`.

**Open**
- 60 fps holds, 120 Hz does not: the portrait runs at about 82 fps with uneven pacing. If that shows, lower AO samples or drop AO first, then fewer blur taps.
- Not measured at the full 1117 px height (about 12 % more pixels than measured).
- Jumping to the portrait with key `8` gives one 40–50 ms frame with the effects, none without. Not seen in the normal ride.
- AO darkens the needle mound noticeably, and the strength of blur, AO and bloom is a matter of taste: `APERTURE_MAX`, `MAX_BLUR`, `AO_INTENSITY`, `BLOOM` at the top of `post.js`.
- The blur shows slight grain on large blurred areas.

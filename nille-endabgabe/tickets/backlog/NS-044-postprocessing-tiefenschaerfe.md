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

- [ ] Portrait: head of the hero ant sharp, crowd behind it soft (screenshot)
- [ ] Stations 1/2: no blur, pass deactivated, colours pixel-identical to rendering without composer
- [ ] Cost measured, fps ≥ 60 at pixelRatio 1.5

## Sources

- three.js example `webgl_postprocessing_dof`
- Circle of confusion: https://en.wikipedia.org/wiki/Circle_of_confusion

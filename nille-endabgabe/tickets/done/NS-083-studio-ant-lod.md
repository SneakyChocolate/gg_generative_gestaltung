# NS-083 Every ant is the studio ant: three levels of detail

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: L · Assignee: agent · Depends on: NS-036, NS-037

## Goal

At every distance the audience sees the ant that was designed in ant-studio. The simple ellipsoid ants from NS-035 disappear.

## Context

The model is the most carefully made part of the project and must be shown off. The full model cannot be the crowd: measured on 24.12.2026 it has 457,000 triangles, 119 meshes and takes 130 ms to build. With 1,200 ants that would be over 500 million triangles.
So the detail follows the camera. All levels come from the same shape functions in `ant-v2.js`, so the silhouette stays identical.

| Level | Who | Triangles per ant | Technique |
|---|---|---|---|
| Hero | 1 ant in the portrait, 2 in the finale | 457,000 | full model, NS-039 |
| Near | the ~40 ants closest to the camera | ~8,000 | baked, instanced |
| Crowd | all others | ~1,000 | baked, instanced |

## Implementation

1. Copy the studio files to `src/render/station3/hero/` (name the source). Give `sdfMesh` and `roundSeg` a segment parameter instead of the fixed `128 × 96` and `16`.
2. `bakeAnt(level)`: build body, head with eyes and mandibles, legs, antennae in rest pose, without hairs and shells. Merge into one geometry with `aPart`, `aLimb`, `aPivot` as in `antGeometry.js`, so the tripod gait shader keeps working. Studio forward axis is +z, bake it to +x and normalise the length to 1.
3. Give the walking shader a knee: femur and tibia as separate limbs. Stiff legs are visible in the near level.
4. Material: colours of the preset `'Rote Waldameise'`, baked AO (`aAO`), roughness and clearcoat close to the studio. Near level additionally gets the abdomen bands.
5. **Job colour:** no more blue and green balls. A narrow band on the abdomen, strength ~0.25 of today's area. It must remain recognisable directly after the metamorphosis, so start it at full strength and let it fade to the accent within 3 s.
6. Per frame, sort into near and crowd by camera distance with hysteresis (in below 3.0 units, out above 3.5), so that no ant flickers between levels.
7. Interpolate position and heading between two sim ticks (`alpha`). Follow ants by `id`, because indices change on death. Otherwise legs and bodies stutter at 120 Hz.

## Files

New: `src/render/station3/hero/*`, `src/render/station3/bakeAnt.js`. Changed: `antGeometry.js` (removed at the end), `antMaterial.js`, `crowd.js`.

## Done when

- [x] Image with hero, near and crowd ant at the same size side by side: same silhouette
- [x] Slow dolly from overview to 1 unit distance: no visible popping (video)
- [x] ≥ 60 fps with 1,300 ants and shadows
- [ ] Nobody would call the ants toys (Philipp approves)

## Result

Every ant in station 3 is now baked from `createAnt`, with the same shape and pose functions as the studio. The ellipsoid ants are gone.

**Files**
- New `src/render/station3/hero/ant-v2.js` and `ant-material-v2.js`: copies from ant-studio. Segment counts are a `detail` parameter (default = studio resolution), `anatomy` is exposed for baking. Removed: v1, other presets, `applyPreset`, `setLayers`, exploded view, debug views (NS-039 names the first two as part of the return value; both only served the studio panel).
- New `bakeAnt.js`: `bakeAnt('near' | 'crowd')`, 10,080 and 1,240 triangles including the crumb. Both build together in about 44 ms on first load.
- `antMaterial.js`: tripod gait with two-bone IK in the vertex shader (coxa, femur, tibia, tarsus), scape and funiculus move separately, studio cuticle, translucency, abdomen bands, job colour. The shadow uses the same pose.
- `crowd.js`: two instanced meshes, hysteresis 3.0/3.5, interpolation by `id`.
- `index.js`: passes alpha and camera on and drives the job colour fade. `main.js`: one added argument (`camera`), needed for the distance to the camera. `lights.js` unchanged. `antGeometry.js` removed.

**Decisions**
- Bands, job colour and pubescence are computed in the fragment shader for both levels, not in vertex colours. They look identical at the switch and do not depend on vertex density. AO is in the alpha of the vertex colour.
- Job colour: one of the four abdomen plates (about 22 % of its length). `crowd.jobStrength.value` runs from 1 to 0 in 3 s after station 3 becomes visible; NS-082 can drive it directly.
- Near is chosen by distance only, without a limit of 40. Next to the nest that is up to about 205 ants.
- The drawn heading is low-pass filtered (0.4 per tick), because the sim adds heading noise every tick and the bodies twitched. The sim is unchanged.
- Limbs are slightly thicker in the shadow pass only, otherwise leg shadows vanished and the ants seemed to float.
- 11 of 16 vertex attributes used, so `aForm` (NS-084) fits. Eyes, head, gaster and antennae have their own `aPart` and `aPivot`.

**Checked** (`?seed=1`, headless Chrome with Metal on the M1 Max, 1600×900 at 1.5)
- Silhouette overlap (intersection over union, same rest pose, hero without hairs): hero/near 0.98 side and 0.98 top, hero/crowd 0.95 and 0.92, near/crowd 0.95 and 0.93. `tickets/img/NS-083-levels.png` (left to right: hero, near, crowd).
- Dolly: 144 switches measured by rendering the same frame with both levels. The switch changes 7 % (median), 18 % (95th percentile), 26 % (maximum) of what normal motion changes from one 60 fps frame to the next. No brightness shift, so no cross-fade was added. `NS-083-dolly.mp4` (3.0 MB), `NS-083-dolly.png`.
- Images: `NS-083-portrait.png`, `NS-083-mid.png`.
- Performance, 10 s benchmark, 1,345 ants at the start falling to about 1,230:

| View | fps, uncapped | 1 % low, uncapped | GPU ms (before) | Triangles (before) | Draw calls |
|---|---|---|---|---|---|
| Overview | 198 | 53 | 7.1 (5.8) | 7.6 M (6.5 M) | 20 |
| Close | 191 | 47 | 7.3 (4.2) | 9.5 M (6.5 M) | 21 |
| Nest | 172 | 45 | 8.6 (5.5) | 11.3 M (6.5 M) | 24 |

  With the headless 60 Hz limit: 60 fps, 1 % low 56 to 58, the same as before this ticket. CPU of the crowd: 0.24 ms per frame plus 1.3 ms per sim tick.
- Interpolation: at 120 Hz the step length within an ant varies by less than 0.01 %. Removing 40 ants one after the other caused no jump in the others (largest step 0.0105 units, as before). After 200 hidden frames all ants are at their sim position in the first frame.
- Foot slip relative to body movement, calculated from the uploaded instance data with the shader's foot formula: 0.6 % walking straight, 14 % median while turning (23 % without the heading filter), 95th percentile 60 %.
- `node --test src/sim/`: 32 pass. `npm run build`: only `dist/index.html` (600 kB), runs via `file://` without console errors.

**Open**
- Philipp's approval of the look.
- Not measured on a real 120 Hz display. At the nest 8.6 ms GPU is slightly above the 8.3 ms that 120 Hz needs.
- Feet slip in turns, because the stance does not know the turn. Only feet planted in the world (hero, NS-039) solve this completely.
- Ants walk through each other on busy roads. The sim has no avoidance; in close-ups it is visible.
- Below about 0.5 units camera distance single shadow map pixels are visible (minimum shadow width in `lights.js`).
- The carried drupelet is a dented, shiny, translucent drupelet without the style hair from `food.js`.

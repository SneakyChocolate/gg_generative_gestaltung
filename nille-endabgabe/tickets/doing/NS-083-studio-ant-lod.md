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

- [ ] Image with hero, near and crowd ant at the same size side by side: same silhouette
- [ ] Slow dolly from overview to 1 unit distance: no visible popping (video)
- [ ] ≥ 60 fps with 1,300 ants and shadows
- [ ] Nobody would call the ants toys (Philipp approves)

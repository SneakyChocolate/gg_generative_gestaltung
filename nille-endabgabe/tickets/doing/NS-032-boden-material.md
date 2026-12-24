# NS-032 Ground material: soil

Milestone: M4 · Category: look · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-031, NS-107

## Goal

The ground reads at first glance as damp forest floor or soil, also in close-up next to the hero ant.

## Context

References come from the mood board (NS-107). If Philipp took his own macro photos (NS-107), prefer these as texture: this is "own source material", which the assignment explicitly asks for.
Few, well-made effects (lecturer feedback). The material should stay calm so the ants in front of it remain readable.

## Implementation

- `MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })`.
- Vertex colors from height and slope: hollows darker and damper (humus `#2e2018`), crests lighter and drier (`#6b5038`), steep spots slightly redder (`#5a3826`). Plus `±4 %` noise per vertex against banding.
- Detail normal map procedural (canvas 512², crumbs as small depressions like `cuticleNormalMap` in `../mockups/ant-model.js`), `wrapS/T = RepeatWrapping`, `repeat = 12`, `normalScale = 0.6`.
- Prepare a shader hook (`onBeforeCompile`, `customProgramCacheKey`), into which NS-038 later builds the trails. Here only uniform `uTrail` (texture, default black) and the mapping world position → UV. No visible effect yet.
- If photos: albedo as `map` instead of vertex colors, vertex colors only as light modulation.

## Formulas

Slope: `slope = 1 − n.y`. Color: `mix(dry, wet, smoothstep(0.2, −0.4, h))`, then `mix(·, red, smoothstep(0.15, 0.4, slope))`.

## Files

Changed: `src/render/station3/terrain.js`. New: `src/render/station3/soilMaterial.js`.

## Done when

- [x] Screenshot from portrait distance (camera 0.5 above the ground) and from overview
- [x] No visible tile pattern from the overview
- [ ] Philipp has approved the look (note in the result)

## Sources

- three.js `onBeforeCompile`: https://threejs.org/docs/#api/en/materials/Material.onBeforeCompile

## Rework (24.12.2026)

In the current render the ground looks like orange peel: grains of equal size, evenly distributed. After NS-043 (light) and before approval:

- [ ] Three grain sizes instead of one: dust, crumbs, a few real clods as small instanced meshes with their own shadow
- [ ] Break up the repetition: second detail layer with a different scale and rotation, mixed by noise
- [ ] Trodden roads smoother and lighter at the edge, so that they are readable from above
- [ ] With own photos (NS-107): photo as `map`

## Result

**Files:** new `src/render/station3/soilMaterial.js`. Changed: `src/render/station3/index.js` (material + `paintSoil` on the terrain), `src/render/station3/scatter.js` (needles now taper to a point, see below). `terrain.js` stayed unchanged: the color logic sits in `paintSoil(geometry)` in the material module, the terrain mesh stays generic.

**API:** `createSoilMaterial()` → `{ material, trail }`. `trail` is the uniform object `uTrail` (default: black 1×1 `DataTexture`). NS-038 sets `trail.value`. In the shader `vTrailUv = position.xz / 30 + 0.5` (local station coordinates, the terrain lies at the origin of the station group). In the fragment shader, after `roughnessmap_fragment`, there is already `float trail = texture2D(uTrail, vTrailUv).r;`, still without effect. `customProgramCacheKey = 'soil'`.

**Implementation:**
- Vertex colors following the formula in the ticket (`#6b5038` dry, `#2e2018` humus, `#5a3826` steep, ±4 % jitter). Plus, deviating: the height in the moisture term is shifted by `0.6·(noise2(0.2·x, 0.2·z) − 0.5)`. With heights of only ±0.3 the ground was otherwise almost monochrome ("chocolate cake"). This way damp, dark patches appear independent of the relief.
- Detail normal map 512², `repeat = 12` (one tile = 2.5 units), `normalScale = 0.6`, `anisotropy = 8`. **Deviation:** crumbs are raised, densely packed grains (30,000, radius 0.8–3.2 px, i.e. about 0.004–0.016 units or 0.2–0.6 mm at ant = 8 mm), not depressions. Depressions like in `cuticleNormalMap` looked like a moon surface in grazing light.
- **Additionally** a grey detail albedo (`map`) from the same grain field: each grain has its own brightness (0.6–1), the gaps are dark (0.45). Without it the normal map looked like uniform orange peel. This is also the route by which photos (NS-107) will later come in as `map`.
- Needles now taper to a point (`radiusTop = 0.3·r`). Up close they otherwise looked like wooden dowels.

**Checked** (Playwright, SwiftShader, seed 2, preliminary light from NS-031, without tone mapping like the main page; AgX tested, hardly any difference):
- Portrait: camera 0.5 above the ground, with a capsule at ant size (0.2) as scale. Overview from 20/26. Both in `img/NS-032-uebersicht-portraet.png`.
- Top view of the whole station (34 units distance): no tile pattern visible. The grains disappear in mipmapping; only relief, damp patches and needles remain visible.
- Building the whole station 3 now takes about 100 ms (the grain maps cost about 45 ms, once at start). At runtime only two texture lookups are added.

**Sign-off:** Philipp has **not yet** approved the look (checkbox open).

**Check against the photos from NS-107 once they are there:**
- Ground colors `DRY #6b5038`, `WET #2e2018`, `RED #5a3826` (come from the ticket, not from photos)
- Strength of the damp patches (`MOISTURE = 0.6`, frequency 0.2)
- Grain size and contrast (`DETAIL_REPEAT`, radii, `GAP_SHADE 0.45`, `CRUMB_SHADE 0.6–1`, `normalScale 0.6`). With photos: albedo as `map` instead of the generated grains, vertex colors only as modulation.
- Needle colors `#7a4a24`/`#a8743a` and stone color `#7a6a58` (NS-033)

**Open:**
- The overall impression depends heavily on the light. The preliminary light (sun 3, 20°) makes the ground quite bright and sandy in the overview. NS-043 must tune light and exposure together with this material.
- Stones have no ground contact without shadows. This comes with NS-043.

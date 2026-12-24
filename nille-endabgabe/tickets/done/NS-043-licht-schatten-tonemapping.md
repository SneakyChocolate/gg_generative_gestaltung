# NS-043 Light, shadow, tone mapping

Milestone: M4 · Category: look · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-037

## Goal

Station 3 has warm, low-standing light with soft, long shadows. Stations 1 and 2 stay unlit and color-true.

## Context

The contrast between the stations should come from *more technique per station*, not from effects everywhere (concept, legibility). Light is the strongest means for this: 2022 and 2024 flat, today light and shadow.
Reference: macro nature film, golden hour (moodboard NS-107). `../ant-studio/index.html` uses `AgXToneMapping` and `RoomEnvironment` for the cuticle reflections.

## Implementation

- `src/look/lights.js`:
  - Sun: `DirectionalLight('#ffd9a8', 3)`, elevation ~20°, azimuth such that the shadows fall diagonally to the camera in the portrait.
  - Fill light: `HemisphereLight('#bcd4ff', '#3b2a1e', 0.6)`.
  - Environment: `PMREMGenerator` + `RoomEnvironment` → `scene.environment`, strength via `envMapIntensity ≈ 0.3` on the station 3 materials (`scene.environmentIntensity` exists only from r163 on). Purpose: highlights on the ants.
- Do this ticket **before** judging ground, ants or plants: every look approval so far suffered from the provisional light. It also decides NS-032.
- Light from behind and the side (backlight in the portrait), so that hairs and leaves glow at the edge. In the studio this makes most of the effect.
- Day and night of the sim last only 6 s together. **Do not** couple the light to them, it would flicker. The light stays golden hour.
- Shadows: `renderer.shadowMap.enabled = true`, `type = PCFSoftShadowMap`. `sun.shadow.mapSize = 2048²`. Shadow camera orthographic, follows the camera focus: ±16 in the overview, ±2 near the ground (otherwise one shadow texel is as wide as an ant leg). Snap to texels against shimmering, `bias = −0.0005`, `normalBias = 0.02`. `castShadow` only for ants, hero, stones, needles. `receiveShadow` for ground, stones.
- `renderer.toneMapping = AgXToneMapping`, `toneMappingExposure = 1`. All materials of stations 1 and 2 (incl. diagrams) `toneMapped: false`, so that royalblue stays royalblue. This only works without postprocessing, see NS-044.
- Station 1 and the flat state of station 2 receive no shadows. During the metamorphosis the shadow strength grows with it (NS-082).

## Files

New: `src/look/lights.js`. Changed: `src/main.js`, station 3 materials.

## Done when

- [ ] Portrait screenshot: ant casts a soft shadow onto the relief, no shadow acne
- [ ] Stations 1/2: colors pixel-identical to before (color picker on royalblue)
- [ ] Cost of shadows measured (`perf.js`, on/off)

## Sources

- three.js Shadows: https://threejs.org/manual/#en/shadows
- AgX: https://github.com/sobotka/AgX

## Result

**Done.** `src/look/lights.js` (new) sets AgX, the shadow map, the environment, the sun and the hemisphere light. `lights.update(focus, viewDistance)` moves the shadow camera; `main.js` passes `controls.target` and the camera distance, NS-041 can pass anything else. The lights hang in the station 3 group, so station 2 alone renders no shadow pass. `addProvisionalLights` is gone from `station3/index.js`.

The ants have a `customDepthMaterial` with the same vertex code and the same `uTime` as the visible material (`antMaterial.js`, `crowd.js`). Swapping in three's default depth material changes 144,984 pixels of the 1920×1080 portrait.

### Changed numbers

| What | Ticket | Now | Reason |
|---|---|---|---|
| Sun | `#ffd9a8`, 3 | `#ffbf78`, 12 | at 20° only a third of the light reaches flat ground; the image was grey and muddy |
| Hemisphere | 0.6 | 1.1 | keeps shadows from going black next to the stronger sun |
| `envMapIntensity` | 0.3 | ants 0.35, everything else 0.1 | 0.3 on the soil is a white fill that washes out the shadows |
| Shadow half width | ±2 / ±16 | 1.7 × camera distance, clamped to 2–22, in quarter-octave steps | the plate is rotated against the light, its corners need ±21; small steps hide the change of sharpness |
| Shadow camera shape | square | half as high as wide | at 20° the height is stretched about 3× on the ground, so this sharpens the long direction for free |
| `bias`, `normalBias` | −0.0005, 0.02 | 1.3 texels each | the fixed values equal about 0.03 and 0.02 units, more than an ant leg is thick |
| `receiveShadow` | ground, stones | also ants and needles | otherwise they stay sunlit inside a shadow |

Unchanged: elevation 20°, azimuth −120°, 2048², PCFSoft, exposure 1.

### Checks

M1 Max, Chrome with Metal, `?seed=1`, camera set from a test script.

- [x] **Portrait:** `tickets/img/NS-043-portrait.png`, also `NS-043-mid.png` and `NS-043-overview.png` (1600×900, tick 2400). Legs and bodies cast shadows onto the relief; no acne seen, also not in a 3× zoom. No pixel near white or black in the three images.
- [x] **Stations 1/2 against HEAD:** tick 900, five views of 1,440,000 pixels each, three runs: 0 different pixels. Royalblue is exactly (65, 105, 225) on both sides, 93,513 pixels in the station 2 close-up. No `toneMapped` was missing. An earlier run showed 18,884 different pixels in a station 1 view and 5 in a station 2 view; they disappeared once no live frame ran before the freeze (probably the chart animation, which uses wall time).
- [x] **Shadow cost**, 1920×1080, 1,170 ants, 4 alternating runs of 120 frames, median GPU ms. Measured with the timer query `perf.js` uses, but from the test script instead of `?bench`:

| View | On | Off | Difference of the means |
|---|---|---|---|
| Overview | 2.33 1.95 2.17 2.25 | 1.82 1.60 1.69 1.51 | about 0.5 |
| Portrait | 1.96 1.95 1.95 2.09 | 1.62 1.83 1.81 1.68 | about 0.25 |

- **Shimmer:** moving the focus by about 0.0015 units changes 19–49 pixels per step, without snapping about 106,000.
- **Extent step:** one step changes 0.9 % of the portrait pixels clearly (> 25/255), a full doubling 5 %.
- `node --test src/sim/`: 32 of 32. `npm run build`: only `dist/index.html`, 532 kB, runs via `file://` in Chrome without console errors (Firefox and Safari not checked).

### Open

- **First press of M:** one frame of 75–77 ms, before this ticket 49 ms (shader compilation). Later presses do not recompile. NS-082 should render the soil view once during loading.
- Shadows end outside the shadow camera without a fade. In the test views this was not noticeable; distant stones in low views have no cast shadow.
- The terrain does not cast shadows, so hills do not shade the ground behind them.
- Shadow cost is not measured at the full 5,000 ants.
- Shadow edges are only slightly soft. PCFSoft has a fixed blur of a few texels.
- The black background works against the golden hour in low views (NS-087).
- Trails look lighter than the ground against the light, because the smoothed soil reflects the sun (NS-032).
- The job colours on the abdomens now stand out strongly, mainly the greens (NS-084).
- Sprouts and hairs do not glow at the edge: no translucency was built, and the sprouts were not judged in close-up.

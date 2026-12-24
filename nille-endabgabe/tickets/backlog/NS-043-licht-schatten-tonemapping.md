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

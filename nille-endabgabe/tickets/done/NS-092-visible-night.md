# NS-092 Night is visible on the soil

Milestone: M5 · Category: look · Priority: P1 · Size: S · Assignee: agent · Depends on: –

## Goal

In station 3 the viewer sees when it is night, the rule that sends the ants home.

## Context

Night shapes behaviour and energy cost in the sim, but the light in station 3 never changes. A day lasts 6 s and the night 35 % of it, so a full blackout would flicker.

## Implementation

1. `src/look/lights.js`: sun intensity and colour follow `sim.clock.dayProgress` on a smooth curve. Night is dimmer and cooler, never dark (start: 65 % intensity).
2. Haze and background follow the same value.
3. Stations 1 and 2 stay unchanged.

## Done when

- [ ] Screenshots at noon and midnight, same camera
- [ ] 20 s video: the change is noticeable and does not flicker
- [ ] No frame rate loss

## Result

In station 3 the light now follows the night of the colony. It reuses `nightness()` from `nest.js`, the curve that already sends the ants into the nest: dusk 0.9 s from `1 - NIGHT_FRACTION`, dawn 0.72 s after the day wrap, continuous across the wrap. It reads `sim.params.NIGHT_FRACTION`, so it follows the seed, also after `restart()`.

**Night at full strength:** exposure 0.75, sun `#ffbf78` → `#d4c0c0`, sky light `#bcd4ff` → `#90acff`, haze and background tinted `(0.55, 0.72, 1.1)`.

**Deviations**
- Start value not kept. With 65 % and a blue sun the soil turned grey-violet and the single ant on shaded soil nearly vanished. Now 75 % and a milder colour.
- Dimming is done with `toneMappingExposure`, not with sun intensity alone: sky light, environment map, haze and backdrop would otherwise stay at day brightness. Flat materials are `toneMapped: false` and not affected.

**Files:** `look/lights.js`; `main.js` (passes `nightness` to the lights); `render/station3/surroundings.js` (haze and backdrop take a tint from `fog.color`); `README.md` (one sentence, rule 8).

**Split picture:** the soil on the right keeps the day-night cycle, the flat 2024 half and the small station 1 stay constant. It is the same station 3 as before, and 2D never had light.

**Sim speed**
- `P` only pauses the camera; sim and light go on.
- 12x warm-up: the colony is hidden while it runs and the flat stations take no light, so nothing strobes.
- Wave: the flat part is unchanged, the rising soil has the light of the current time.

**Images** (`tickets/img/`, seed 58, night share 50 %, day 32, sim frozen, only the time of day set)
- `NS-092-noon.png`, `NS-092-midnight.png`: nest overview, same camera.
- `NS-092-compare.png`: noon left, midnight right: overview, hero, road, ancestor pair.
- `NS-092-split.png`, `NS-092-wave.png`: noon left, midnight right.
- `NS-092-night.mp4` (20 s, 10 s static camera, then the ride), `NS-092-strip.png` (one frame per second). Recorded with a scratch Playwright script on the GPU, because `tools/record.mjs` starts at station 1.

**Judgement:** clearly noticeable, mostly as a change from warm orange to dull brown. Ancestor pair and hero stay readable. The hero shot on shaded soil is dim already at noon and is the weakest at night. Whether the strength is right on the presentation screen or beamer is not tested.

**Checked**
- Stations 1 and 2 at noon and midnight: pixel-identical (PSNR inf).
- Video, static part: largest brightness step between frames 2.4 of 255 (range 75 to 95).
- After a restart (new seed, night share 0.339): exposure between 0.75 and 1.0, matching the curve for that share.
- Frame rate, build over `file://`, vsync off, 1728x996, two rounds, before → after: overview 98/98 → 99/99, hero 85/83 → 85/86, pair 70/69 → 70/69 fps.
- `npm test` 38/38, `vite build` ok.

**Open**
- With a short night (share 20 %) full darkness lasts only 0.3 s of the 6 s day, plus the two ramps. Not looked at in a picture.

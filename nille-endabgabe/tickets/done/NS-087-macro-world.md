# NS-087 Macro world: leaves, moss, horizon

Milestone: M4 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-081, NS-043

## Goal

Seen from ant height, station 3 is a forest without an edge. No visible slab, no black void, no station 1 in the background.

## Context

Today the ground ends in a hard edge in front of a black background. There is also nothing tall in the picture, so the ants have no scale. A few very large, calm things work better here than many small ones.

## Implementation

- **Beyond the plate:** a wide ring of ground out to a radius of ~60, coarse, same material and height function without the rim drop. Ants stay on the inner 30 × 30. Appears with the metamorphosis (outer ring fades in with the end of the wave).
- **Haze:** exponential fog in warm grey-brown plus a matching background gradient. It hides the end of the ring and station 1. Only active with `w → 1`, stations 1 and 2 stay clear.
- **Large shapes at the edge,** out of focus most of the time: 5–8 fallen leaves (curved plane with veins in the normal map, translucent against the light), 2–3 twigs, one acorn, 3–5 moss cushions (instanced blades), blurred trunks as dark verticals in the haze.
- Translucent leaves: reuse the approach from ha5 (plant materials).
- Nothing large on the roads: respect `blocked()` in `scatter.js`. Large things that ants could walk through become obstacles as in NS-034.
- Everything placed by seed.

## Files

New: `src/render/station3/surroundings.js`. Changed: `terrain.js`, `scatter.js`, `index.js`.

## Done when

- [ ] Panorama from ant height: no edge, no void, no station 1 in any direction
- [ ] Scale is clear at first glance (berry, leaf, ant)
- [ ] Ants remain the most conspicuous thing in the picture
- [ ] Two seeds: visibly different places

## Result

**Done**, with one miss: the GPU cost is above the target of about 1 ms (see the table). From ant height, station 3 now stands in a forest at golden hour. The slab edge, the void and station 1 are gone in every direction checked.

**Files**
- New `src/render/station3/surroundings.js`: haze, backdrop, trunks, leaves, acorn, moss, twigs, ring rocks and ring needles. Own `mulberry32` stream.
- `terrain.js`: rim drop removed. The ring shares the edge vertices of the plate (one mesh, two material groups), so there is no crack and no overlap. It is a square of ±60 with low hills outside the plate.
- `scatter.js`: exports `blocked` and `createRockGeometry`, returns `occupied` (rocks and sprouts).
- `index.js`: adds the surroundings, returns `haze` and `setWorldWeight`.
- `soilMaterial.js` (extra): trails fade out within 0.9 units outside the plate instead of smearing; a second material for the ring. The look of the soil is unchanged.
- `main.js` (extra): sets `scene.fog`, holds `setWorldWeight`, puts station 1 and the dark plane into one group that can be hidden.

**For NS-082: `setWorldWeight(w)` in `main.js`**, w from 0 to 1. It drives the opacity of ring, large things and backdrop, and the haze. Station 1 and the dark plane are hidden at exactly 1. Key M calls it with 0 and 1.
- The fog object always exists and only its density changes, so materials are not recompiled because of the weight.
- It is one weight for the whole scene, not a wave per point.
- Between 0 and 1, whatever is visible of stations 1 and 2 gets haze too. If they must stay clear, set `fog: false` on their materials.
- The five large things on the plate are obstacles from the first tick. Station 2 shows them as discs.

**Decisions**
- Haze is height fog, thin when seen from above. It is mixed in before tone mapping, by overriding three's fog and tone mapping shader chunks. Materials with `fog: false` are not affected.
- Obstacles: 2 leaves, 1 acorn and 2 moss cushions on the plate, one circle each. Leaf tips reach beyond their circle but are curled up, so ants can pass under them. Twigs and all other large things are outside the plate.
- Trunks leave a gap of ±40° towards +z for the camera at the start of the ride. Only the painted backdrop fills it.

### Checks

Headless Chrome with Metal, `?seed=1` and `?seed=7`, loop frozen and stepped from a test script. Another agent used the GPU, so timings are rough.

- [x] **Panorama:** `tickets/img/NS-087-panorama.png`, 8 directions each from inside the plate, from its edge and from a corner (two rows each). The same for seed 7, not saved.
- [x] **Scale:** `tickets/img/NS-087-macro.png` (seed 7, tick 400), berry, leaf and ants in one frame.
- [ ] **Ants most conspicuous:** true on busy roads in close-ups. In wide views the red berries stand out more, and from above the ants are tiny. For Philipp to judge.
- [x] **Two seeds:** `tickets/img/NS-087-seeds.png`, left seed 1, right seed 7. Overview: `tickets/img/NS-087-overview.png`.
- **Stations 1 and 2** against HEAD at tick 900, six views of 1,440,000 pixels: 0 different pixels. For this, both sides used only the old rock obstacles and hid the obstacle discs. Station 2 is also identical after switching M on and off.
- **Obstacles:** 0 ants inside over 3,000 ticks for seeds 1, 7 and 42, smallest distance 10 sim units.
- **Population at day 10**, before and after: seed 1 1332 / 1296, seed 7 1234 / 1228, seed 42 1406 / 1398.
- **Height of the ants** above the rendered ground in the former rim zone: -0.003 to 0.006 units (58 samples, so few), elsewhere -0.008 to 0.022.
- Rocks, needles and sprouts keep their x/z. 16 to 22 needles per seed near the old rim changed height by up to 0.011.

| 1600×900 at 1.5 | Overview | Close | Low, towards the sun |
|---|---|---|---|
| GPU ms, HEAD | 4.3–5.7 | 5.0–6.0 | 4.7–5.5 |
| GPU ms, now | 6.6–7.7 | 6.3–6.9 | 6.6–7.9 |
| Triangles, HEAD / now | 7.5 / 8.4 M | 9.6 / 10.3 M | 9.2 / 10.3 M |
| Draw calls, HEAD / now | 20 / 32 | 21 / 32 | 24 / 33 |

- Medians of 70 frames, three alternating runs, repeated once (the ring got finer in between). Switching the new objects off within one page saves 1.8, 0.5 and 1.3 ms; the rest is the haze and noise. Moss and ring cost most, about 0.65 ms each in the overview.
- Loading: building station 3 takes about 160 ms longer (175 to 335 ms). The first frame of station 3 takes about 210 ms instead of 130 ms.
- Shadows: in a dolly away from a leaf, frames where the shadow camera changes size differ about as much as the others (18 % against 16 % of the pixels, maxima 20 %). Not judged in a video.
- `node --test src/sim/`: 32 of 32. `npm run build`: only `dist/index.html`, 618 kB, no console errors via dev server and `file://` in Chrome.

### Deviations

- More than the ticket lists: about 420 small fallen leaves, 9 rocks and 3,500 needles on the ring, 20 trunks, and a backdrop with soft light spots. Without the litter the ring looked like a desert.

### Open

- GPU cost, see above. Fewer moss shoots or no moss shadow is the first place to save.
- Trunks are smooth up close and have soft edges on purpose. A camera path outside the plate can run through one.
- The mid-ground is pale towards the sun, which comes partly from the soil (NS-032).
- Regrown food only keeps clear of the obstacle circles, so a berry can end up touching a leaf tip.

# NS-086 Food: berries and seeds

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-081

## Goal

Station 3 shows the food. A raspberry or a pile of seeds is visibly carried away piece by piece until nothing is left.

## Context

Today the ants run to empty ground, because the pallets are drawn only in station 2. In the original they were called pallets and shown as green circles. There are 91 of them with 100 units each. This is also the only place where scarcity, the engine of selection, becomes visible.

## Implementation

- `src/render/station3/food.js`, two kinds, chosen by the hash of the position (not `Math.random`):
  - **Raspberry:** ~40 drupelets on a small core, arranged in a spiral. Material with clearcoat and a slight red glow from inside (cheap wrap lighting is enough, no transmission).
  - **Seed pile:** ~40 seeds, elongated, ochre to dark brown, loosely piled.
- Each food source shows `ceil(40 · amount / palletAmount)` pieces, removed from the outside and top. A piece that disappears shrinks within 0.2 s. All pieces in two `InstancedMesh`es.
- New growth: scale from 0 in 1 s with soft easing.
- What ants carry matches the source: red drupelet or seed instead of the uniform crumb. The sim does not store the kind, so derive it from the nearest source at the moment of picking up and keep it by ant `id`.
- Size: a raspberry is about three ant lengths wide (~0.6 units).
- **Station 2:** `PALLET_FULL = 20` is out of date since the amount became 100. The discs are five times too large and dominate the picture. Use `params.palletAmount` and the footprint of the berry, area proportional to the amount, so disc and berry coincide in the metamorphosis.

## Files

New: `src/render/station3/food.js`. Changed: `src/render/station3/index.js`, `crowd.js`, `src/render/station2.js`.

## Done when

- [ ] Time lapse of one raspberry from full to gone
- [ ] Close-up: ant in front of raspberry, looks like macro photography
- [ ] Station 2: roads are the main thing again, not the green discs
- [ ] At most 4 additional draw calls

## Result

**Done.** `src/render/station3/food.js` (new) draws every food source in station 3 as a raspberry or a seed pile, chosen by a hash of its position. Ants carry a red drupelet or a seed that matches the source. The discs in station 2 have the footprint of the berry (radius 0.3) and an area proportional to the amount.

- **Raspberry:** 40 drupelets on a golden-angle spiral, slightly dented, each with one dry style (the hair). Every berry is tilted differently. Clearcoat, plus wrap light and light shining through from the sun side. The core is 14 pale knobs in the same `InstancedMesh`; it shrinks once fewer than 24 drupelets are left.
- **Seed pile:** 40 ridged seeds, each laid at the lowest of 12 tried places, so they rest on each other. Removed in reverse order, so nothing loses its support.
- **Updates:** matrices are written and uploaded only for sources that are changing. If station 3 was hidden for more than 0.5 s, it jumps to the current state without animation.
- **Carried item:** the kind is taken from the nearest source at pickup and kept by ant `id` (`crowd.js`). `aCarry` is 0 = nothing, 1 = drupelet, 2 = seed. An ant that already carries something when station 3 is first shown gets the kind of the source nearest to it at that moment, which can be wrong.

### Checks

`?seed=1`, Chrome with Metal, loop frozen and stepped from a test script. Another agent used the GPU, so timings are rough.

- [x] **Time lapse:** `tickets/img/NS-086-timelapse.png`, seven states from 100 to 0 units, raspberry on top (ticks 1–1635), seeds below (ticks 1–1183).
- [x] **Close-up:** `tickets/img/NS-086-closeup.png` with an ant carrying a drupelet, `tickets/img/NS-086-seeds.png` with an ant carrying a seed. Overview: `tickets/img/NS-086-overview.png`.
- [x] **Station 2:** `tickets/img/NS-086-station2.png`, before and after at tick 1800. With the discs hidden, both images are identical.
- [x] **Draw calls:** 4 more, exactly the limit.

| Overview, 1920×1080 | Before | After |
|---|---|---|
| Draw calls, colour | 9 | 11 |
| Draw calls, shadow | 4 | 6 |
| Triangles, colour + shadow | 1.6 M | 5.7 M |
| GPU per frame, median | 1.7 ms | 3.3 ms |
| Station 3 update on the CPU, mean | 0.72 ms | 0.75 ms |

- The food update alone takes 0.01–0.02 ms on average. Building all sources takes about 80 ms once, now during loading. Catching up after 20, 60 and 120 s hidden took 0.2, 4 and 22 ms.
- Carried kind against the source that lost a unit: 53,634 comparisons over 1,200 ticks, 0 wrong.
- First frame after 30 s hidden and the frame 0.1 s later have the same matrices, so no animations are replayed.
- `node --test src/sim/`: 32 of 32. `npm run build`: only `dist/index.html`, 556 kB (not opened via `file://`).

### Deviations

- `antGeometry.js` and `antMaterial.js` changed as well: the crumb is larger and rounder and gets its shape and colour from `aCarry`. NS-083 must keep `aPivot` at the centre of the crumb.
- The raspberry mesh has 54 instances per berry instead of 40, because of the core.

### Open

- The food adds 4.1 M triangles, and there is no simpler version for distant sources. If the budget gets tight, start there.
- Sources can overlap, because the sim keeps no distance between them. In the overview a berry stands inside a seed pile.
- Rocks: over 6,000 ticks with 44 regrown sources none came closer than 0.33 to a rock's nominal radius, so no contact. Other seeds may differ.
- Ants have no collision with the food. They reach under the berry and partly into the seed pile.
- The glow ignores shadows, so a berry in the shadow of a rock still glows a little.
- The carried drupelet is a plain ball without clearcoat and looks simpler than the berry in close-up.
- Without depth of field (NS-044) the background is as sharp as the berry.
- NS-082 can multiply its weight into `growth` in `write()`; `updateSource` then has to keep writing while the weight changes.

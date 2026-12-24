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

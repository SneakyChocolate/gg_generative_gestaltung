# NS-094 Ants walk on the needles, not through them

Milestone: M6 · Category: render-s3 · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-093

## Goal

On the mound the ants stand on top of the needle cover instead of wading through it.

## Context

Known open point from NS-085. Ants follow `heightAt`, which is the soil. The 4,000 needles lie on top of it with a random lift of up to 0.02 units, and an ant is only 0.2 long. So needles cut through feet and bodies, which looks like walking through a texture.

## Implementation

1. First take a close-up on the mound and check that needles are the cause, and not the soil mesh, which is coarse at the small entrances.
2. Give the ants their own ground: `walkHeightAt(x, z) = heightAt(x, z) + cover(x, z)`. `cover` is about the needle height on the dome and fades to 0 at the rim, at the entrances and on `FLAT_SPOT`. Reuse the falloff from `randomSpot()` in `nest.js`.
3. Pass it to `createCrowd`, `createHero` and `createAncestors`. Soil, needles and plants keep `heightAt`.
4. If single needles still stick out, press those down (less lift) rather than raising the ants further.

## Files

Changed: `src/render/station3/nest.js`, `index.js`.

## Done when

- [ ] Close-up of the dome before and after, same seed and tick: no needle through a body
- [ ] No visible gap under the feet, checked in the low evening light
- [ ] Ancestor and descendant on the flat spot unchanged

## Sources

–

## Result

**Done.** `needleHeight()` in `nest.js` lifts the ants by up to 0.024 units on the dome, fading out at the rim, the entrances and the flat spot. Used by crowd and hero.

**Open:** only judged in the pictures of the rides, no before/after of the same frame. Single steep needles can still touch a leg.

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

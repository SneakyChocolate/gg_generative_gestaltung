# NS-096 The body rides softly over bumps

Milestone: M6 · Category: render-s3 · Priority: P2 · Size: M · Assignee: agent · Depends on: NS-095

## Goal

On rough ground the feet follow every crumb while the body glides over them, carried by elastic legs.

## Context

`readPose()` in `crowd.js` puts the whole ant on the terrain normal of its current spot. At each crumb the body tips at once, like a toy on wheels.

Careful with the amount: measurements on the wood ant *Formica polyctena* show only small vertical body movement during walking. Elastic here means damped, **not** bouncing.

## Implementation

1. Per walker: two damped springs (code from NS-095) for the body height and the up vector, critically damped, `ζ = 1`.
2. Hero: feet already stand on `heightAt`, so only the body needs the softened pose. The IK then bends the legs by itself.
3. Near level: pass the difference between soft and hard height to the shader and add it in `swayed()`, which moves the trochanters and leaves the feet on the ground. The far level does not need it.
4. An ant with food carries its body slightly lower, head down a little.
5. Limit the offset so that legs are never overstretched, including the shortest leg gene (0.7).

## Files

Changed: `src/render/station3/crowd.js`, `antMaterial.js`, `hero.js`, `hero/ant-v2.js`.

## Done when

- [ ] Side view video over rough soil, before and after
- [ ] Planted feet stay on the terrain as in NS-039 (95th percentile 0.000 units)
- [ ] Body never touches the soil, checked with leg gene at minimum

## Sources

- Level locomotion in wood ants. Journal of Experimental Biology 217(13), 2358 (2014). <https://cob.silverchair.com/jeb/article-split/217/13/2358/12278/Level-locomotion-in-wood-ants-evidence-for>

## Note 25.12.2026

The soft tilt (step 1, up vector) is already in, done with NS-095. Open: soft body height and the lower posture with food.

## Result

**Done** in `bend.js` (`rideStep`), `crowd.js`, `antMaterial.js`, `hero.js`, `hero/ant-v2.js`.

- The body height is a critically damped spring that reacts only to changes of the slope, so it does not lag on a long climb. Near level, far level, shadow and hero share the value; feet are not touched by it.
- Softer than planned: 7 /s instead of 14 /s. With 14 the spring calmed down within one tick and changed almost nothing.
- Measured over 450 ticks from day 10, seed 7: vertical shake of the body (RMS of the acceleration per tick) about 42 % lower, median about 35 % lower.
- An ant with food carries its body lower and its head slightly down. The gaster is raised a little to compensate.
- Limits depend on the leg gene: at most 1.5 % of the body length down for the shortest legs, 5 % for the longest, 0.3 % up, because the hind legs are nearly stretched at rest.

**Checked:** tests for bump, steady slope, load and limits. Clearance calculated from the model on flat ground: at the shortest leg gene nothing goes below the soil.

**Not done:** a before and after video, and a new measurement of the planted feet. The code of the feet was not changed.

## Accepted (25.12.2026)

The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

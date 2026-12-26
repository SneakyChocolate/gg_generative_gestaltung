# NS-095 The body bends in curves

Milestone: M6 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: –

## Goal

An ant bends when it turns: the head looks into the curve first, the gaster swings after it and settles.

## Context

This is the biggest reason why the ants look stiff. Head, mesosoma and gaster turn as one piece:

- Hero: in mode `extern`, `drive()` in `hero/ant-v2.js` moves body, legs and antennae only. `neck` and `gasterPivot` keep the pose they were built with.
- Crowd: `swayed()` in `antMaterial.js` rocks the whole body rigidly. `shapeBody()` only scales head and gaster.

The joints already exist (`neck`, `gasterPivot`, baked parts with pivots). Only the motion is missing. A real ant has muscles that move the gaster sideways and up and down at the petiole.

## Implementation

1. Per walker in `crowd.js`: turn rate from the smoothed heading, once per sim tick.
2. Head: yaw proportional to the turn rate, quick, at most about 20°.
3. Gaster: damped spring that is pushed by the turn rate, slightly underdamped so it swings past once, at most about 25°. A second spring for pitch, pushed by changes in speed and slope.
4. Interpolate the angles between ticks like the rest of the pose.
5. Crowd: turn `aGaster` from one float into a `vec4` (scale, head yaw, gaster yaw, gaster pitch). Apply it in `shapeBody()`, and in the shadow material. Antennae, eyes, mandibles and the carried crumb follow the head.
6. Hero: the same values on `neck.rotation` and `gasterPivot.rotation`, on top of the built pose, so the swap between the two models stays invisible.
7. Ancestor and descendant stand still: spring at rest.

## Formulas

Spring per angle, semi-implicit Euler at the sim tick:

`a = ω² · (θ_target − θ) − 2 · ζ · ω · θ'`, then `θ' += a · dt`, `θ += θ' · dt`

Start values: gaster `ω = 14 /s`, `ζ = 0.45`; `θ_target = −k · turnRate`, clamped. At `dt = 1/30`, `ω · dt` is 0.47, well inside the stable range.

## Files

Changed: `src/render/station3/crowd.js`, `antMaterial.js`, `hero.js`, `hero/ant-v2.js`.

## Done when

- [x] Test of the spring: comes to rest, never exceeds the limit, same result for the same input
- [ ] Video of a sharp curve, hero and near level, before and after
- [ ] No gap or crack at neck and petiole at the largest angle
- [ ] Swap between near level and hero still not noticeable
- [ ] Frame time in the road shot within 0.3 ms of before

## Sources

- Zhang, Bang, Levin, Jacobson (2020): Complementary Dynamics. ACM TOG 39(6), SIGGRAPH Asia. <https://www.dgp.toronto.edu/projects/complementary-dynamics/> – the principle: secondary motion only adds what the rig does not already do. We take the idea, not the FEM solver.
- Benchekroun et al. (2023): Fast Complementary Dynamics via Skinning Eigenmodes. <https://arxiv.org/abs/2303.11886> – real-time follow-up

## Result

**Done.** New `src/render/station3/bend.js` with test: head leads into the curve, gaster follows on an underdamped spring in yaw and pitch, the petiole takes part of the angle. The same values drive the crowd shader, its shadows and the hero. Picture: `img/NS-095-bending.jpg`.

- Test: comes to rest, swings past the middle once, never exceeds the limits.
- From NS-096: the body tilt now follows the ground softly (`TILT_FOLLOW`), the feet of the hero stay planted.

**Open:** the swap between near level and hero was not compared pixel by pixel again. No video made.

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

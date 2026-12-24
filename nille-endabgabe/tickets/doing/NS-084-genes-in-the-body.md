# NS-084 Genes visible in the body

Milestone: M4 · Category: render-s3 · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-083

## Goal

You can see an ant's genes in its build. As selection proceeds, the colony visibly changes shape.

## Context

Until now only `size` was visible. Measured on 24.12.2026 with the current parameters, 4 seeds, position of the mean within the gene range (0 = minimum, 1 = maximum):

| Gene | Day 0 | Day 33 | Direction |
|---|---|---|---|
| speed | 0.50 | 0.70 | faster, all 4 seeds |
| drunk | 0.49 | 0.31 | steadier, all 4 seeds |
| size | 0.50 | 0.39 | smaller, all 4 seeds |
| sight | 0.50 | 0.48 | no clear trend |

## Implementation

`src/render/station3/phenotype.js`: `formOf({ speed, sight, drunk, size })`, one function for all levels of detail. `t` = position of the gene in its range.

| Gene | Body | Factor |
|---|---|---|
| speed | leg length | `lerp(0.7, 1.5, t)` |
| drunk | antenna length, steady ants have long antennae | `lerp(1.35, 0.7, t)` |
| sight | eye size, head slightly with it | eyes `lerp(0.6, 1.6, t)`, head `lerp(0.9, 1.1, t)` |
| size | overall scale | `gSize`, as today |

- Hero: `createAnt` already takes `head`, `gaster`, `legs`. Add `eyes` and `antennae` in the same way.
- Near and crowd: instance attribute `aForm` (vec4), scaled in the shader around `aPivot`. The body has to rise with the leg length so that the feet stay on the ground.
- Not a gene but useful: abdomen thickness follows `energy` (0.85–1.1). Hungry ants look thin.
- The mapping is an artistic decision. Write the table into the README (NS-062).

## Files

New: `src/render/station3/phenotype.js`. Changed: `bakeAnt.js`, `antMaterial.js`, `crowd.js`, `hero/ant-v2.js`.

## Done when

- [ ] Image: minimum, middle and maximum of each gene next to each other, recognisable without a label
- [ ] Feet touch the ground for all extremes
- [ ] Two colony screenshots, day 0 and day 33: difference visible

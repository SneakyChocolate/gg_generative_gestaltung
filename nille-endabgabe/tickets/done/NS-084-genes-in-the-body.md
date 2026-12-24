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

## Result

Genes now shape every ant in station 3. `phenotype.js` holds the mapping; hero, near and crowd use the same factors.

**Files**
- New `phenotype.js`: `formOf(genes, ranges)` gives `legs, antennae, eyes, head, size` with the factors of the ticket. `gasterOf(energy, fullEnergy)` gives 0.85 to 1.1. New `phenotype.test.js`.
- `hero/ant-v2.js`: `eyes` and `antennae` added. With `legs` the body now rises and the feet spread around the leg joint (before, the body height was fixed).
- `antMaterial.js`: the same shape in the vertex shader, for colour and shadow. Bands and relief still use the unscaled position, so they do not swim.
- `crowd.js`: `aForm` (legs, antennae, eyes, head) and `aGaster`; stride length follows the leg length.
- `bakeAnt.js`: neck pivot, extra rings for the neck, crowd petiole with 8 instead of 6 sides.

**Decisions**
- `aGaster` is a separate attribute, because the head is a fifth value and does not fit in the vec4. 13 of 16 vertex attributes are used.
- The gaster scales as a whole, not only in thickness, as `createAnt` already did. It follows the energy with a delay (5 % per tick), so that eating does not make it jump.
- Short-legged ants carry the gaster a little higher, otherwise a full one would touch the ground.
- Stance travel 0.25 to 0.245 body lengths: the front leg was over-stretched by 0.14 % before.

**Fixed on the way**
- Floating claw tips: the claw arc started about 0.04 studio units away from the tarsus. Claws now start at the tip and curve to the ground.
- Gap between thorax and head, and in the crowd level at the petiole. Both existed before; short legs made the neck gap visible.

**Checked** (`?seed=1`, headless Chrome with Metal, M1 Max)
- `tickets/img/NS-084-genes.png` (near) and `NS-084-crowd.png` (crowd). Columns minimum, middle, maximum; rows speed, drunk, sight (closer view), size, energy.
- Feet on a flat plane, computed with the real shader code for 24 combinations of extremes, 2 carried pieces and 20 phases, both levels, colour and shadow pose (without the shadow pass's limb thickening): the lowest point of every stance foot is 0.0011 to 0.0031 body lengths below the ground, never above. Longest leg reach 99.5 % of the leg length. Nothing else touches the ground; the closest is a long antenna on short legs (0.002 body lengths).
- Feet on the real terrain, height of the foot point in scene units (an ant is about 0.2 long), 5th / 50th / 95th percentile: long legs -0.0041 / 0.0014 / 0.0077 (before -0.0018 / 0.0013 / 0.0059), short legs -0.0014 / 0.0014 / 0.0056 (before -0.0024 / 0.0015 / 0.0071).
- Foot slip relative to body movement, all visible ants, median / 95th percentile:

| Legs | Before | After | Straight only, before | Straight only, after |
|---|---|---|---|---|
| short (< 0.9) | 12.3 % / 71 % | 10.9 % / 62 % | 0.5 % / 8 % | 0.4 % / 8 % |
| long (> 1.3) | 8.0 % / 54 % | 9.3 % / 64 % | 0.5 % / 8 % | 0.6 % / 8 % |

- Silhouette overlap, side / top:

| Form | hero/near | hero/crowd | near/crowd |
|---|---|---|---|
| all factors 1 | 0.98 / 0.98 | 0.95 / 0.93 | 0.96 / 0.93 |
| long legs, long antennae, big eyes, full | 0.97 / 0.97 | 0.95 / 0.91 | 0.95 / 0.91 |
| short legs, short antennae, small eyes, hungry | 0.97 / 0.97 | 0.94 / 0.93 | 0.96 / 0.93 |

- `NS-084-day0.png` and `NS-084-day33.png`, same camera. Mean position in the gene range, day 0 to day 33: speed 0.51 to 0.69, drunk 0.48 to 0.32, size 0.49 to 0.37, sight 0.49 to 0.54. 500 and 431 ants.
- Cost: triangles +1 % (close view 9.51 M to 9.62 M), same draw calls, 60 fps with the 60 Hz limit. Uncapped, close view, three alternating runs: 119, 104, 159 fps before; 144, 125, 144 fps after. Another process used the GPU at the same time. GPU time with the limit was higher after the change in 5 of 6 pairs (close view 5.7 to about 8.8 ms); the uncapped runs do not confirm this.
- `node --test src/`: 35 pass. `npm run build`: only `dist/index.html` (601 kB), runs via `file://` without console messages.

**Open**
- "Day 0 and day 33: difference visible" is only weakly met. Differences between single ants are clear, but the mean shifts by only 0.12 to 0.18 of the range and the spread stays large. Without a hint a viewer will probably not notice it. NS-088 (ancestor and descendant) can show it directly.
- Eyes and head are readable in close-ups only.
- Long-legged ants slip more in turns, because their feet are further from the centre of rotation. Feet planted in the world would solve it (hero, NS-039).
- GPU time should be measured again on an idle machine.

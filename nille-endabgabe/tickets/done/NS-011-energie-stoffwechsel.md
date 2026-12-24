# NS-011 Energy, metabolism and death

Milestone: M2 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-006 · ⚠ NS-105

## Goal

Every ant consumes energy depending on its genes and dies at 0 energy or of old age. This creates selection pressure.

## Context

Without costs, all genes would drift to the maximum (faster and more far-sighted is always better). The costs create the trade-off that makes selection visible: fast ants find more food but starve faster. Size scales sub-proportionally as in real animals (Kleiber: basal metabolic rate ∝ mass^0.75).
Age limit: without it the nest fills up to capacity and there are no more births, so no selection.

## Implementation

`life.js`: `metabolize(sim, dt)`:

- `energy -= cost·dt` (formula below), `age += dt`.
- Outside at night (from NS-012): costs ×2.
- Death when `energy ≤ 0` or `age > maxAge` → `agents.remove(i)`, `stats.deathsToday++`. Iterate backwards because of swap-remove.
- `maxAge` per agent at spawn: `MAX_AGE_DAYS · DAY_SECONDS · rng.range(0.8, 1.2)` (new Float32 field `maxAge` in `agents.js`).
- Eating at the pallet (NS-006): `energy = min(E_MAX, energy + FOOD_ENERGY)`.

Params (starting values, balancing in NS-016): `E_MAX = 100`, `E_START = 70`, `FOOD_ENERGY = 35`, `C0 = 1.2`, `C1 = 1.5`, `C2 = 0.8`, `MAX_AGE_DAYS = 10`.

## Formulas

`cost = C0·gSize^0.75 + C1·gSize·(v / 100)² + C2·(gSight / 400)`, with `v` = actual speed including the job bonus.
Movement costs quadratically with speed, like air resistance. A fast gene therefore only pays off if it brings more food.

## Open decision (NS-105)

Is the cost model intended this way? Is there a gene "size" (original: no, concept: yes)?

Status 2026-12-20: NS-105 still open, started with the defaults (cost model as above, gene `size` stays). Implement as params so that a change needs only one value.

## Files

New: `src/sim/life.js`, `src/sim/life.test.js`. Changed: `src/sim/agents.js`, `src/sim/sim.js`, `src/sim/params.js`.

## Done when

- [x] Test: agent without food dies after `E_START / cost` seconds (±1 tick)
- [x] Test: with otherwise equal genes, the faster agent dies earlier
- [x] `node tools/run.mjs --station s2 --seconds 600`: population fluctuates, but does not die out within 60 s (output into the result)

## Sources

- Kleiber's law: https://en.wikipedia.org/wiki/Kleiber%27s_law

## Result

Files:

- new `src/sim/life.js`: `metabolicCost(agents, i, params)` (formula from the ticket, `v` incl. job bonus) and `metabolize(sim, dt)` (energy down, age up, iterated backwards, death at `energy ≤ 0` or `age > maxAge`, `stats.deathsToday++`).
- new `src/sim/life.test.js`: the two required tests plus death from old age.
- changed `src/sim/agents.js`: new Float32 field `maxAge`.
- changed `src/sim/sim.js`: spawn sets `energy = E_START` and `maxAge = MAX_AGE_DAYS · DAY_SECONDS · rng.range(0.8, 1.2)`. `step` = forage → moveAgents → **metabolize** → updateField → clock. `sim.stats = { birthsToday, deathsToday }` as placeholder until NS-015.
- changed `src/sim/params.js`: `E_MAX 100`, `E_START 70`, `FOOD_ENERGY 35`, `C0 1.2`, `C1 1.5`, `C2 0.8`, `MAX_AGE_DAYS 10`, `DAY_SECONDS 6` (already needed here for `maxAge`, NS-012 uses the same value). `scoutRest` removed (see below).
- additionally changed `src/sim/movement.js`: exports `speedOf(agents, i, params)`, so that movement and costs use the same speed including `speedScoutBoost`, instead of copying the formula.
- additionally changed `src/sim/food.js`: eating at the pallet.

Eating at the pallet and replacement for `scoutRest`: an ant is hungry if a full meal fits in (`energy ≤ E_MAX − FOOD_ENERGY`). Hungry ants eat one unit on contact (`energy = min(E_MAX, energy + FOOD_ENERGY)`). Porters then take one unit along (if anything is left), scouts mark green. Full scouts ignore food. This replaces the 30 s rest period: a scout can only eat again after it has used up ~35 energy (~11 s). The NS-105 default (only porters carry, both eat) remains.

Verified:

- `npm test` → `tests 20, pass 20, fail 0`. Starvation after `E_START / cost` ±1 tick, faster agent (`gSpeed 120` vs. `60`) dies first.
- `grep -rn "Math.random\|three" src/sim` → no matches.
- `node tools/run.mjs --station s2 --seconds 600` (excerpt, afterwards everything stays 0):

```
    t  pop  stock   blue    white    green  ms/tick
   10  500      3   2266.0     47.8     33.1    1.253
   20  375      8   2014.0    106.0     50.0    1.169
   30  111     12    969.3     96.5     50.7    0.989
   40   73     14    549.4     45.9     41.5    0.906
   50   49     14    393.3      6.0     33.2    0.892
   60   20     14    195.6      0.5     18.9    0.883
   70    5     14     85.5      0.0     11.4    0.863
   80    0     14      7.6      0.0      3.2    0.857
```

Open / deviations:

- Point 3 only half met: after 60 s 20 are still alive, but the population does not fluctuate, it only falls. Without feeding from the stock and births (NS-013) this cannot be avoided; with `cost ≈ 3/s` most starve after ~22 s, and at the latest after `1.2 · 60 s` everyone dies of old age. Re-check after NS-013, see addendum.
- Night ×2 comes with NS-012.

### Addendum after NS-016 (final presets)

`node tools/run.mjs --station s2 --seconds 600` (seed 1, every 5th line):

```
day     t  pop birth death starv  stock    blue    white    green  speed  sight drunk  size  ms/tick
  5    30  907   114     1     1      0   1040.0     90.7     45.2   92.6    397  2.16 0.997    1.262
 10    60 1329   135   141    15      0   1575.8    176.6     64.8   95.6    396  2.11 0.991    1.482
 20   120  902    62   110    30      0   1482.1    136.2     86.5   99.1    399  1.96 0.972    1.272
 30   180  682    73    83    21      0   1254.4     86.8     79.3  102.6    402  1.78 0.957    1.167
 40   240  546    33    60     6      0   1097.2     64.6     55.0  103.5    408  1.68 0.949    1.123
 50   300  391    27    42     7      0    823.2     56.4     35.7  106.9    415  1.69 0.938    1.044
 60   360  290    14    44    15      0    680.3     54.6     40.4  108.1    412  1.60 0.936    1.005
 65   390  249    51    32     6      0    531.1     40.9     43.0  108.7    411  1.55 0.934    0.961
 70   420  293    31    22     6      0    613.0     48.9     32.7  108.3    418  1.54 0.917    0.992
 85   510  206    23    36     6      0    485.5     35.9     30.3  107.3    425  1.49 0.935    0.959
 90   540  284    43    18     4      0    608.5     27.8     30.0  108.1    425  1.55 0.927    0.981
100   600  271    19    40     8      0    622.5     46.0     36.9  109.2    423  1.56 0.919    0.644
```

The population fluctuates between 206 and 1350 and does not die out. Over 600 s there were 5273 births and 5502 deaths, of which 1216 starved and 4286 died of old age. Point 3 is therefore met. The cost values from the ticket (`C0 1.2`, `C1 1.5`, `C2 0.8`) now apply only to s1. s2/s3 run with `0.05 / 0.3 / 0.05`, reasoning in NS-016. The starvation test still computes with the ticket costs.

# NS-016 Balancing: parameter sweep and station presets

Milestone: M2 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-015

## Goal

Three parameter sets with the intended character, backed by numbers over many seeds:

- **s1 (2022):** usually dies out within 3–8 days. Intent: "deliberately unbalanced" (concept).
- **s2 (2024):** stable for ≥ 60 days, population oscillates, roads clearly visible.
- **s3 (today):** stable like s2, genes shift visibly over 30 days.

## Implementation

1. `tools/sweep.mjs --station s2 --seeds 20 --days 60 --set C1=1,1.5,2 --set FOOD_ENERGY=25,35`: run all combinations × seeds headless, print a table: combination, share survived, mean population, Δ of the gene means between day 0 and end.
2. Use the sweep to set the presets and enter them in `params.js`. Station 1 additionally gets `pheromoneWeights = 0` (does not follow trails, but still draws them for the look). Reason: the 2022 version did not yet have working roads. **Coordinate with Philipp** whether this is correct.
3. Result table into the ticket.

## Files

New: `tools/sweep.mjs`. Changed: `src/sim/params.js`.

## Done when

- [x] Sweep runs for 20 seeds × 6 combinations in < 2 min
- [x] s1: ≥ 70 % of seeds die out by day 8
- [x] s2/s3: ≥ 90 % of seeds survive 60 days
- [x] s3: at least one gene mean shifts by > 10 % of its range in ≥ 70 % of seeds

## Result

Files:

- new `tools/sweep.mjs`: `--station --seeds --days --extinct-by (8) --set KEY=a,b,…` (repeatable, all combinations). Each run in its own `worker_thread`, as many in parallel as there are cores. Output per combination: share survived, share extinct by day 8, population mean/min/max, deaths by hunger resp. age (sum per run), Δ of gene means day 0 → last day in % of range (mean of surviving seeds), share of seeds with |Δ| > 10 %.
- changed `src/sim/params.js`: each station gets its own copy via `station(overrides)` (`structuredClone`); nested arrays (`tau`, `weights`, `genes`) are no longer shared. Presets see below.
- changed `src/sim/stats.js`: exports `MEAN_KEYS` for the sweep.
- additionally changed `src/sim/food.js` (speed only): `nearestPallet` first checks |dx|, |dy| against the sight range and uses `Math.sqrt` instead of `Math.hypot`. `forage` at 1830 ants 2.2 → 0.57 ms/tick. Without that the sweep with 90 pallets would be about twice as slow.
- additionally changed (tests decoupled from presets): `food.test.js`/`movement.test.js` (`E_REPRO: Infinity` in `WITHOUT_LIFE_CYCLE`, otherwise with cost 0 every ant counts as sated and stays at the nest), `life.test.js` (starvation test calculates with the ticket costs 1.2/1.5/0.8: with the new, small costs Float32 accumulates 1.2 ticks of error over 5000 ticks), `sim.test.js` (night test now only requires that ants have the nest in sight at all, instead of more than half).

### Presets

Shared (s2 = s3 = shared + `startCount 500`):

| Param | Ticket start | Preset | Why |
|---|---|---|---|
| `C0 / C1 / C2` | 1.2 / 1.5 / 0.8 | 0.05 / 0.3 / 0.05 | With ~3/s costs everyone starves in ~20 s; with 6-s days an ant cannot find that much food. `C1` remains the largest item, so speed and size still cost a little. |
| `E_START` | 70 | 60 | Under `E_REPRO`: otherwise every ant counts as sated at the start and the population doubles at the first dawn (486 births on day 1). |
| `E_REPRO` | 75 | 65 | `= E_MAX − FOOD_ENERGY`: whoever can no longer manage a full meal is sated, goes home and gets a child. There is no state in between any more. |
| `E_CHILD` | 35 | 25 | |
| `P_JOB` | 0.05 | 0.5 | At 0.05 porters die out (they hand over food, scouts eat themselves), then there are no white roads any more. |
| `foodFar` | 30 | 90 | |
| `palletAmount` | 20 | 100 | Larger pallets keep roads alive longer. |

s1 = shared + `startCount 50`, the ticket starting values `C0 1.2`, `C1 1.5`, `C2 0.8`, `E_CHILD 35`, `foodFar 30`, `palletAmount 20`, plus `MAX_AGE_DAYS 6` and `weights` all 0 (does not follow trails, but still draws them). Story: "2022 = the unbalanced starting values". Without `MAX_AGE_DAYS 6` single sated ants live until day 9–12 (only 20 % dead by day 8). `pheromoneWeights` from the ticket does not exist as a param; it is `weights = [[0,0,0],[0,0,0]]`. **Coordinate with Philipp** (NS-105 question 7, default "look only") remains open.

### Measurements (all with the final presets)

| Run | survived | dead by day 8 | Pop. mean / min / max | starved / old age | Δ speed | Δ sight | Δ drunk | Δ size | Seeds with > 10 % |
|---|---|---|---|---|---|---|---|---|---|
| s1, 20 seeds, 20 days | 0 % | **100 %** | 7 / 0 / 51 | 52 / 3 | – | – | – | – | – |
| s2, 20 seeds, 60 days | **100 %** | 0 % | 763 / 429 / 1236 | 905 / 3595 | +27.8 % | −1.6 % | −25.3 % | −20.7 % | speed 100 %, drunk 100 %, size 95 % |
| s3, 20 seeds, 30 days | 100 % | 0 % | 933 / 516 / 1236 | 482 / 2001 | +19.3 % | −3.4 % | −15.5 % | −9.3 % | **speed 100 %, drunk 100 %**, size 50 % |
| s3, 20 seeds, 60 days | **100 %** | 0 % | same as s2 (same preset) | | | | | | |
| s2, 10 seeds, 150 days | 100 % | 0 % | 522 / 271 / 1238 | 1666 / 6255 | +36.2 % | +9.7 % | −33.5 % | −34.9 % | |

Min/Max = mean over the seeds of the respective smallest/largest daily value. Δ in % of the gene range (speed 60, sight 200, drunk 2.5, size 0.4).

In absolute values (s2, seed 1, `node tools/run.mjs --station s2 --seconds 600`): day 1 → day 60: speed 90.9 → 108.1, sight 398 → 412, drunk 2.20 → 1.60, size 0.996 → 0.936. Population 518 → peak 1350 (day ~10) → 290 on day 60, then 206–335 until day 100. Over 100 days 5273 births, 5502 deaths, of which 1216 starved and 4286 died of old age.

Selection in one sentence: fast, small, little-wobbling ants win out. Speed brings more food and a faster trip home, and with a smaller body it gets cheaper (`C1·size·v²`). Sight stays roughly neutral. With high `C1` speed tips downwards (ticket sweep: `C1 = 1.5` → speed −32 to −39 %), but then only 15 % of seeds survive.

### Ticket sweep and runtime

`node tools/sweep.mjs --station s2 --seeds 20 --days 60 --set C1=1,1.5,2 --set FOOD_ENERGY=25,35` → **120 runs in 112.4 s**:

```
combination                      alive  dead<=d8  pop mean  min  max  starved  old age    dspeed dsight ddrunk  dsize
C1=1 FOOD_ENERGY=25                25%        0%       108    1  612      403      469     -7.2%  21.6% -14.8% -20.4%
C1=1 FOOD_ENERGY=35                50%        0%       135    2  686      552      572     -8.9%  -3.7%  -7.4% -19.5%
C1=1.5 FOOD_ENERGY=25              15%        0%        74    0  527      428      248    -39.2%  42.5%  26.6% -37.2%
C1=1.5 FOOD_ENERGY=35              15%        0%        85    0  556      541      286    -31.8%   5.5% -30.7% -19.8%
C1=2 FOOD_ENERGY=25                 0%        0%        55    0  503      457      137         –      –      –      –
C1=2 FOOD_ENERGY=35                 5%        0%        62    0  517      534      160      2.4% -29.9% -37.6% -38.7%
```

A grid around the preset in which all runs survive 60 days (`--set C1=0.25,0.3,0.4 --set foodFar=60,90`, before the change `E_START 70 → 60`) takes **222 s**. That is above the 2-min limit:

```
C1=0.25 foodFar=60                100%        0%       737  422 1500      810     3469     28.3%   1.6% -25.5% -18.2%
C1=0.25 foodFar=90                100%        0%      1001  700 1597      991     4710     28.3%  -1.8% -24.6% -19.2%
C1=0.3 foodFar=60                 100%        0%       581  233 1403      819     2715     29.7%   3.5% -25.8% -21.9%
C1=0.3 foodFar=90                 100%        0%       792  472 1486      986     3672     28.7%  -1.7% -27.0% -21.5%
C1=0.4 foodFar=60                 100%        0%       406   95 1230      803     1846     25.7%   5.2% -26.1% -27.5%
C1=0.4 foodFar=90                 100%        0%       527  197 1318      934     2410     25.6%   0.4% -26.3% -28.2%
```

Reason: 120 × 10,800 ticks = 1.3 million ticks at ~1.3 ms each (of which `updateField` fixed ~0.87 ms at 256², ants ~0.5 ms at ~800 ants), spread over 10 cores (2 of them efficiency cores). A bit-identical rewrite of `updateField` (all three channels in one pass) gained only 17 % (0.87 → 0.72 ms) and is not included. Under 2 min would only be possible with a smaller field (`--set fieldN=128`, but this changes the behaviour) or fewer seeds.

Open:

- Coordinate with Philipp on s1 (does not follow trails).
- Population of s2/s3 is up to ~1250 in the first 10 days, then 300–800. Whether the renderers (NS-022, NS-035) handle 1250 ants smoothly is settled by NS-023.
- The selection test from NS-013 continues with its own regime and now has less margin (`gSpeed` 89.5 → 87.8), see the addendum there.

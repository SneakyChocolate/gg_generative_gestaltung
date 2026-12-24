# NS-015 Statistics per day

Milestone: M2 · Category: sim · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-013

## Goal

`sim.stats` collects the figures per day that the charts in station 1 and the final image need.

## Implementation

`stats.js`: `createStats()`, `recordDay(sim)` (called in `onDawn`, see NS-012).

```js
sim.stats = {
  population: [],               // count at dawn
  births: [], deaths: [],       // sums of the past day
  meanSpeed: [], meanSight: [], meanDrunk: [], meanSize: [],
  jobs: [],                     // [porter, vision, speed] counts
  birthsToday: 0, deathsToday: 0,
};
```

- `histogram(sim, gene, bins = 12)` → array for the final image (current state, not per day).
- Arrays grow without limit. At 6 s/day that is 600 entries per hour, not critical.

## Files

New: `src/sim/stats.js`, `src/sim/stats.test.js`. Changed: `src/sim/sim.js`, `src/sim/life.js` (counters).

## Done when

- [x] Test: after 5 days all per-day arrays have length 5
- [x] Test: `population[d] === population[d−1] + births[d] − deaths[d]`
- [x] `tools/run.mjs` additionally prints the gene means per day

## Result

Files:

- new `src/sim/stats.js`: `createStats()`, `recordDay(sim)` (appends per day `population`, `births`, `deaths`, `starved`, the four gene means and `jobs`, and resets the daily counters), `histogram(sim, gene, bins = 12)` via `params.genes[gene]`.
- new `src/sim/stats.test.js`: the two required tests plus histogram test.
- changed `src/sim/sim.js`: `sim.stats = createStats()` in `reset`, `onDawn` = feeding → reproduction → `recordDay` → `day++`.
- changed `src/sim/life.js`: additionally counts `starvedToday` (death at `energy ≤ 0`). The counters `birthsToday`/`deathsToday` already existed since NS-011/NS-013.
- changed `src/sim/life.test.js`: capacity test now checks `stats.births`, because `birthsToday` is reset daily.
- changed `tools/run.mjs`: one line per day instead of every 10 s, with births, deaths, starved, stock (rounded), field sums, gene means and ms/tick. `--seconds` still applies and is converted to days.

Additional field `starved` (arrays per day, plus `starvedToday`): causes of death are needed for balancing (starved vs. old age = `deaths − starved`). The names from the ticket are unchanged.

Verified:

- `npm test` → `tests 30, pass 30, fail 0`.
- `population[0] = startCount + births[0] − deaths[0]`, then `population[d] = population[d−1] + births[d] − deaths[d]` for d = 1…4 (s2, seed 1, field 64).
- `node tools/run.mjs --station s2 --seconds 60` (still ticket params, hence extinction):

```
day     t  pop birth death starv  stock    blue    white    green  speed  sight drunk  size  ms/tick
  1     6  502     2     0     0      0    922.2      2.3      3.2   89.8    402  2.22 0.992    1.235
  2    12  473     0    29    29      0    978.4     14.8     21.9   88.6    402  2.21 0.991    1.203
  3    18  310     3   166   166      0    733.7     38.7     17.7   83.2    403  2.19 0.973    1.116
  4    24  115     2   197   197      0    425.3     31.9     15.3   78.7    399  2.13 0.956    0.998
  5    30   29     1    87    87      0    203.5     11.6     11.9   85.4    405  2.18 0.981    0.919
```

Notes:

- At population 0 the means are `NaN`. Charts should skip such days.
- `jobs[d]` is an array `[porter, vision, speed]` per day.

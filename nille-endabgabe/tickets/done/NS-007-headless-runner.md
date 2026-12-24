# NS-007 Headless runner and determinism test

Milestone: M1 · Category: infra · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-006

## Goal

A sim runs in the terminal without a browser, prints a short summary, and a test proves determinism.

## Implementation

1. `tools/run.mjs`: `node tools/run.mjs --station s2 --seed 1 --seconds 300` → one line every 10 sim seconds: time, population, nest stock, sum of field channels, ms per tick (average).
2. `src/sim/sim.test.js`: two sims, same seed, 3000 ticks each → hash over all agent arrays and the field identical. Different seed → different hash. Hash: FNV-1a over the bytes of the typed arrays (`new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)`).

## Formulas

FNV-1a 32 bit: `h = 2166136261`, per byte `h ^= b; h = Math.imul(h, 16777619) >>> 0`.

## Files

New: `tools/run.mjs`, `src/sim/sim.test.js`.

## Done when

- [x] `node tools/run.mjs --station s2 --seed 1 --seconds 300` runs through, copy output into the result
- [x] Determinism test green
- [x] ms per tick for s2 noted (basis for the performance gate NS-023)

## Result

Files:

- new `tools/run.mjs`: `node tools/run.mjs --station s2 --seed 1 --seconds 300` (arguments via `node:util` `parseArgs`, defaults s2 / 1 / 300). One line every 10 sim seconds: time, population, nest stock, sum per field channel (blue, white, green), ms per tick averaged over the last 10 s.
- new `src/sim/sim.test.js`: s2, 3000 ticks each, FNV-1a over all typed arrays in `sim.agents` (incl. `id`, `job`, `carrying`) and `sim.field.data`. Seed 1 twice → same hash, seed 2 → different hash.

Checked:

- `npm test` → `tests 17, pass 17, fail 0` (determinism test ~8.7 s, whole suite ~9 s). Hash seed 1 after 3000 ticks: `43e6c439`.
- `node tools/run.mjs --station s2 --seed 1 --seconds 300` (Node 26, MacBook):

```
station s2 seed 1
    t  pop  stock   blue    white    green  ms/tick
   10  500     19   2352.9     61.1      0.0    1.103
   20  500     30   1866.9    388.3      0.0    1.063
   30  500     56   1275.3    511.8      0.0    1.036
   40  500     77   1669.7    424.1     55.8    1.107
   50  500     94   1559.4    304.5     30.1    1.062
   60  500    102   1241.7    236.7     17.1    1.051
   70  500    107   1142.5    207.9     32.3    1.060
   80  500    113   1090.8    168.4     24.5    1.049
   90  500    115    914.4    130.2     16.2    1.036
  100  500    119    740.6    100.6     10.3    1.037
  110  500    126    596.4     66.6      7.9    1.032
  120  500    130    484.1     45.9      5.5    1.028
  130  500    131    375.3     34.6      3.8    1.030
  140  500    132    270.4     22.1      2.2    1.032
  150  500    132    179.6     13.5      0.6    1.020
  160  500    132    112.1      8.3      0.2    1.022
  170  500    133     74.6      5.0      0.0    1.021
  180  500    133     48.6      3.1      0.0    1.020
  190  500    133     30.1      1.9      0.0    1.026
  200  500    134     25.3      1.1      0.0    1.023
  210  500    136     30.1      0.7      0.0    1.022
  220  500    137     27.4      0.4      0.0    1.022
  230  500    141     41.1      0.2      0.0    1.022
  240  500    145     53.6      0.1      0.0    1.021
  250  500    149     73.4      0.1      0.0    1.023
  260  500    151     63.2      0.0      0.0    1.023
  270  500    155     58.4      0.0      0.0    1.024
  280  500    160     78.0      0.0      0.0    1.021
  290  500    164     88.7      0.0      0.0    1.021
  300  500    166     78.1      0.0      0.0    1.023
```

- **ms per tick s2: ~1.02–1.11 ms** (500 agents, field 256²), so roughly 900 ticks/s or about 30× real time. Of this, ~0.87 ms is `updateField` (measurement NS-004). Basis for NS-023.

Deviations / open:

- Population stays at 500; death and birth come with NS-011 / NS-013.
- From ~140 s all food is gone (see NS-006), white and green go towards 0. The stock still rises slowly afterwards, because lost porters randomly find their way into the nest.

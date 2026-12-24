# NS-002 Seedable randomness

Milestone: M1 · Category: sim · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-001

## Goal

`createRng(seed)` returns uniformly and normally distributed random numbers; with the same seed it always returns the same sequence.

## Context

Each run should be different (task), but for debugging and balancing a run must be exactly repeatable. Therefore all randomness in `sim/` goes through this RNG. `Math.random` is forbidden in `sim/`.

## Implementation

- Copy `mulberry32` from `../../ha5/noise.js` (source in the file header).
- API: `const rng = createRng(seed)` with `rng()` → `[0, 1)`, `rng.range(a, b)`, `rng.int(n)` → `0..n-1`, `rng.gauss()` → standard normal distribution, `rng.pick(array)`.
- Seed from URL in `main.js`: `?seed=1234`. Without parameter: `(Date.now() ^ (performance.now() * 1000)) >>> 0`. Print the seed to the console so that a good run can be repeated.

## Formulas

Box-Muller: `u1 = 1 - rng()`, `u2 = rng()`, `z = sqrt(-2·ln(u1)) · cos(2π·u2)`. `1 - rng()` prevents `ln(0)`.

## Files

New: `src/sim/rng.js`, `src/sim/rng.test.js`. Changed: `src/main.js` (read seed).

## Done when

- [x] Test: two RNGs with the same seed return 1000 identical values, different seeds do not
- [x] Test: mean of 10,000 `gauss()` lies within ±0.05, standard deviation within 1 ± 0.05
- [x] `node --test src/sim/` green

## Sources

- Mulberry32: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
- Box-Muller: https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform

## Result

Files:

- new `src/sim/rng.js`: `createRng(seed)` with `rng()`, `range`, `int`, `gauss` (Box-Muller as above), `pick`. `mulberry32` copied from `ha5/noise.js`, source in the file header.
- new `src/sim/rng.test.js`: determinism (1000 values, same vs. other seed) and `gauss` statistics (10,000 values, seed 42).
- changed `src/main.js`: reads `?seed=`, otherwise `(Date.now() ^ (performance.now() * 1000)) >>> 0`, prints `seed … (wiederholen mit ?seed=…)` to the console.

Checked:

- `npm test` → `tests 2, pass 2, fail 0`.
- Cross-check `gauss` with seeds 1, 2, 3, 99, 123456: mean max. |0.020|, std. 0.989–1.013.
- `curl http://localhost:5173/src/main.js` → 200 (Vite transforms without error). Console output in the browser not checked.

Open: `seed` in `main.js` is only used once a sim is connected (`createSim(PARAMS.sX, seed)`, later ticket).

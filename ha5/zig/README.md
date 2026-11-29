# Zig fish-swarm simulation core (wasm + native trainer)

`src/sim.zig` is the simulation core. It owns **all** state: agents, genomes,
energy, RNG, spatial grid and statistics. JavaScript only reads typed-array
views for rendering and drives time through `step()` / `stepMany()`.

The full design decisions are in `../zig-implementation.md`.

## Build & test

```bash
cd zig
zig build -Doptimize=ReleaseFast      # -> zig-out/bin/sim.wasm
node test.mjs                         # headless wasm smoke test
zig build trainer                     # -> zig-out/bin/trainer (native)
zig build train                       # 2 sim hours -> trained-genome.js
```

Then serve `ha5/` over HTTP (e.g. `python3 -m http.server` in `ha5/`) —
`fetch()` does not work from `file://`. The built `.wasm` and trained asset are
committed so teammates only need Zig if they change simulation code.

## Defaults

- 2000 prey + 30 predators. Defined once in `src/sim.zig` (`PREY_COUNT`,
  `PREDATOR_COUNT`); JS and the trainer read them. The fixed-size wasm arrays
  use exactly `PREY_COUNT + PREDATOR_COUNT` slots.
- There is no bounding box or ceiling. Prey roam freely inside radius 50.
  Crossing it costs 10 energy/s immediately (regen is only 3/s) plus 50 energy/s
  for every extra metre, uncapped — so radius 100 is unsurvivable. Predators
  ignore the drain. A hard floor at `y = -15` clamps and damps-reflects all
  agents; prey also lose 70 energy per hit.
- Prey: max speed 12, max accel 18. Predators: max speed 40, max accel 20,
  predictive scripted chase, immortal, eat radius 3.6 (up to ~6.48 behind the
  predator, matching the 3× larger model) with 0.01 s cooldown.
- Energy: `energy += regen*dt - 0.05 * ||thrust||²*dt - radialDrain*dt`, with
  `regen = 3`. Drag is `0.8/s`, so holding speed requires thrust. Braking costs
  energy too.
- Brains: 18 inputs → 12 hidden → 3 thrust outputs (rational `tanh`
  approximation, 267 weights). Input 14 is normalised distance from the tank
  centre (0 centre, 1 at radius 50).
- Evolution: random genomes, 5 s grace period, then on death a child clones
  one alive prey's weights with gaussian mutation (`p=0.08`, `σ=0.25`,
  clamp `[-3,3]`). Base stats never mutate.
- Time: `step()` accumulates into fixed 1/60 s ticks; `stepMany(n, dt)` runs
  exactly `n` ticks for fast-forward training.
- RNG: splitmix64 seeded in `reset(seed)`.

## Headless training

`src/trainer.zig` compiles the same `sim.zig` natively:

```bash
cd zig
./zig-out/bin/trainer --seed 1234 --ticks 432000 --chunk 36000 --out trained-genome.js
```

`zig build train` runs those defaults. 432,000 ticks are two simulated hours;
the prey phase runs on all CPU cores by default (~1 minute on 16 cores, versus
~7 minutes single-threaded). Progress is printed every chunk. The top eight
genomes by fitness are written to `trained-genome.js` (~27 KB):

```js
export const meta = { version: 3, seed: 1234, ticks: 432000, threads: 16, preyCount: 2000, predatorCount: 30, ... };
export const elites = new Float32Array([ /* 8 * 267 floats */ ]);
```

Thread count changes speed only, not results: workers see a tick-start snapshot
and respawns are applied serially in prey-index order, so elites from
`-Dthreads=1` and `-Dthreads=16` are bit-identical. `zig build train` also
accepts `-Dseed=N`, `-Dticks=N`, `-Dchunk=N`, `-Dthreads=N` and `-Dout=FILE` for
one-off runs, e.g. `zig build train -Dseed=42 -Dticks=60000 -Dout=/tmp/bench.js`.
Use `zig build trainer` to keep the binary and pass arbitrary flags directly.

Regenerate the asset when simulation constants change. `../wasm.js` imports it
by default and seeds 20% of prey from mutated elites while leaving 80% random.
It also rejects an asset whose `version`, `preyCount` or `predatorCount` no
longer matches the wasm module.

## Exported wasm functions

| Export | Meaning |
|--------|---------|
| `version()` | ABI version (`3`) |
| `prey_count()` / `predator_count()` | population sizes from Zig |
| `reset(seed)` | start a new run with random genomes |
| `reset_with_elites(seed, fraction)` | start a run seeded from imported elites |
| `step(dt)` | accumulate `dt`, run up to 4 fixed ticks |
| `stepMany(n, dt)` | run exactly `n` ticks |
| `render_ptr()` / `render_count()` / `render_stride()` | `Float32Array`, 8 floats per agent |
| `ids_ptr()` | `Uint32Array`, one id per agent |
| `stats_ptr()` / `stats_stride()` | `Float32Array`, 8 floats |
| `event_ptr()` / `event_stride()` / `event_count()` | `Float32Array`, 6 floats per event |
| `elite_ptr()` / `elite_count()` / `genome_len()` | read current elite pool |
| `genome_input_ptr()` | write 8 × 267 floats; installed by `reset_with_elites()` |

### Render row (8 floats)

`x, y, z, dirX, dirY, dirZ, energy01, kind`

`kind`: 0 = prey, 1 = predator. Ids are in a separate `Uint32Array`.

### Stats row (8 floats)

`time, maxGeneration, deaths, births, bestFitness, avgEnergy, preyAlive, eats`

### Event row (6 floats)

`type, id, x, y, z, parentId` — type `1` birth, `2` energy death, `3` eaten.
Cleared each tick; useful for renderer VFX.

## JS usage

`../wasm.js` wraps the raw exports:

```js
import { ZigSimulation, loadZig, trainedMeta } from '../wasm.js';

const api = await loadZig(); // raw functions, e.g. api.version()
const sim = await ZigSimulation.create({ seed: 1234 });
sim.prey;              // 2000, read from wasm
sim.predators;         // 10, read from wasm

sim.step(dt);          // or sim.stepMany(5, dt)
sim.render;            // Float32Array view
sim.ids;               // Uint32Array view
sim.stats;             // Float32Array view
sim.events;            // Float32Array view (last tick only)
sim.elites;            // Float32Array view of the current elite pool

sim.reset({ seed: 4321 });                   // trained by default
sim.reset({ seed: 4321, trained: false });   // fresh random genomes
sim.reset({ seed: 4321, trainedFraction: 0.5 });
```

Views are refreshed automatically after wasm memory growth; always use the
getters rather than caching a typed array forever.

`../zig-demo.js` is a plain instanced-cone renderer proving the contract.
Replace that file with the pretty fish renderer; no Zig changes needed for
visual-only work. When adding new exports, also list them in `build.zig`
under `export_symbol_names`.

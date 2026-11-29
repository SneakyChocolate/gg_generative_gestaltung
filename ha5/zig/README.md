# Zig → wasm fish-swarm simulation core

`src/sim.zig` is the simulation core. It owns **all** state: agents, genomes,
energy, RNG, spatial grid and statistics. JavaScript only reads typed-array
views for rendering and drives time through `step()` / `stepMany()`.

The full design decisions are in `../zig-implementation.md`.

## Build & test

```bash
cd zig
zig build -Doptimize=ReleaseFast      # -> zig-out/bin/sim.wasm (~small)
node test.mjs                          # headless smoke test
```

Then serve `ha5/` over HTTP (e.g. `python3 -m http.server` in `ha5/`) —
`fetch()` does not work from `file://`. The built `.wasm` is committed so
teammates only need to rebuild if they change Zig code.

## Defaults

- 500 prey + 3 predators, tank half-extents `(30, 15, 20)`.
- Prey: max speed 12, max accel 18. Predators: max speed 18, max accel 8,
  scripted chase, immortal, eat radius 2.5 with 1 s cooldown.
- Energy: `energy += regen*dt - 0.05 * ||thrust||² * dt`, with `regen = 3`.
  Drag is `0.8/s`, so holding speed requires thrust. Braking costs energy too.
  Wall bounces cost 2 energy.
- Brains: 18 inputs → 12 hidden → 3 thrust outputs (`tanh`, 267 weights).
- Evolution: random genomes, 5 s grace period, then on death a child clones
  one alive prey's weights with gaussian mutation (`p=0.08`, `σ=0.25`,
  clamp `[-3,3]`). Base stats never mutate.
- Time: `step()` accumulates into fixed 1/60 s ticks; `stepMany(n, dt)` runs
  exactly `n` ticks for fast-forward training.
- RNG: splitmix64 seeded in `reset(seed, prey, predators)`.

## Exported wasm functions

| Export | Meaning |
|--------|---------|
| `version()` | ABI version (`2`) |
| `reset(seed, prey, predators)` | start a new run |
| `step(dt)` | accumulate `dt`, run up to 4 fixed ticks |
| `stepMany(n, dt)` | run exactly `n` ticks |
| `render_ptr()` / `render_count()` / `render_stride()` | `Float32Array`, 8 floats per agent |
| `ids_ptr()` | `Uint32Array`, one id per agent |
| `stats_ptr()` / `stats_stride()` | `Float32Array`, 8 floats |
| `event_ptr()` / `event_stride()` / `event_count()` | `Float32Array`, 6 floats per event |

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
import { ZigSimulation, loadZig } from '../wasm.js';

const api = await loadZig(); // raw functions, e.g. api.version()
const sim = await ZigSimulation.create({ seed: 1234, prey: 500, predators: 3 });

sim.step(dt);          // or sim.stepMany(5, dt)
sim.render;            // Float32Array view
sim.ids;               // Uint32Array view
sim.stats;             // Float32Array view
sim.events;            // Float32Array view (last tick only)

sim.reset({ seed: 4321 });
```

Views are refreshed automatically after wasm memory growth; always use the
getters rather than caching a typed array forever.

`../zig-demo.js` is a plain instanced-cone renderer proving the contract.
Replace that file with the pretty fish renderer; no Zig changes needed for
visual-only work. When adding new exports, also list them in `build.zig`
under `export_symbol_names`.

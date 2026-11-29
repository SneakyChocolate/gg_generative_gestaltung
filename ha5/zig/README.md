# Zig → wasm simulation core

`src/sim.zig` is the beginning of the simulation core. It is compiled to a
freestanding wasm module; JavaScript keeps the agent data directly in wasm
linear memory, so later changes to the simulation need no JS-side copying.

## Build

```bash
cd zig
zig build -Doptimize=ReleaseFast
# creates zig/zig-out/bin/sim.wasm  (~2 KB)
```

Then serve `ha5/` over HTTP (e.g. `python3 -m http.server` in `ha5/`) —
`fetch()` does not work from `file://`.

## Agent layout

6 `f32` values per agent, interleaved:

| index | 0 | 1 | 2 | 3 | 4 | 5 |
|-------|---|---|---|---|---|---|
| value | x | y | z | vx | vy | vz |

The tank half-extents currently used by `step()` are `(30, 15, 20)`.

## Exported wasm functions

| export | signature | purpose |
|--------|-----------|---------|
| `version` | `() -> u32` | ABI version (currently `1`) |
| `agent_stride` | `() -> u32` | floats per agent (`6`) |
| `alloc_agents` | `(count: u32) -> usize` | byte offset of a zeroed agent buffer, or `0` |
| `free_agents` | `(offset: usize, count: u32) -> void` | release that buffer |
| `step` | `(offset, count, dt, tx, ty, tz) -> void` | one simulation tick |

`memory` is exported as well.

## JS usage

`../wasm.js` wraps the raw exports:

```js
import { ZigSimulation, loadZig } from './wasm.js';

const api = await loadZig();          // raw functions, e.g. api.version()
const sim = await ZigSimulation.create(128);

const data = sim.agents;               // Float32Array view into wasm memory
data[0] = 5; data[1] = 0; data[2] = 0; // agent 0 position

sim.step(1 / 60, [0, 0, 0]);           // steer all agents towards a point
// ... copy data into your THREE InstancedMesh ...
sim.dispose();
```

If wasm memory grows, old typed-array views detach; always get the array via
`sim.agents` (or `sim.view()`) again after any allocation.

`../zig-demo.js` shows a minimal three.js integration: it is called once from
`main.js` and pushes an `update(dt)` object into the existing `agents` array.

## Next steps

Add boids/crowd/predator rules inside `step()` in `src/sim.zig`. Keep the ABI
stable (plain numbers/pointers only); pass agent data through the shared
buffer and add new exported functions in `build.zig`'s `export_symbol_names`.

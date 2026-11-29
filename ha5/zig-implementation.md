# Zig wasm fish-swarm simulation — implementation plan

Status: **implemented** (v2). This file is the context snapshot for future changes. See `zig/README.md` for the current build/API details.

## Context

`ha5/` currently contains a small three.js scene (`main.js`) and a minimal Zig→wasm smoke test:

- `zig/src/sim.zig` — tiny wasm module with `alloc_agents`, `free_agents`, `step(offset, count, dt, target…)`.
- `wasm.js` — JS loader/wrapper around the v1 exports.
- `zig-demo.js` — instanced-cone demo pushed into `main.js`'s `agents` array.
- `zig/zig-out/bin/sim.wasm` — prebuilt module, committed to git so teammates do not need Zig.

The v1 API was only a bridge proof. The real simulation moves **all state into Zig**; JS only reads typed-array views for rendering.

## Confirmed decisions

| Topic | Decision |
|---|---|
| Population | 2000 prey, 30 predators. Single source of truth: `PREY_COUNT` / `PREDATOR_COUNT` in `sim.zig`; JS and trainer read them. Fixed-size arrays use exactly their sum |
| Boundary | No bounding box or ceiling. Prey roam freely inside radius 50. Soft radial fence: crossing 50 costs 10 energy/s immediately (regen is 3/s) plus 50 energy/s per extra metre, uncapped, so radius 100 is lethal. Hard floor at `y = -15` clamps and damped-reflects all agents; prey lose 70 energy per hit |
| Predators | Scripted predictive nearest-prey chase; immortal; 3× larger model, faster than prey but less agile (steering slew rate and wider turning). Eat radius 3.6 (up to ~6.48 behind) to match the size, punishing trailing |
| Prey brains | Shared MLP: **18 inputs → 12 hidden → 3 outputs** (`tanh`), outputs = commanded thrust |
| Energy | Fixed regeneration per tick; cost is proportional to `||thrust||²`. Passive drag means keeping speed requires thrust, so fast cruising costs more. Braking also costs. Radial drain punishes distance from the centre instead of wall bounces |
| Predation | Proximity radius + cooldown, instant eat, no physical fish-fish collisions |
| Reproduction | On prey death: clone one alive prey's weights, mutate only weights; base stats never mutate |
| Bootstrap | Random genomes, 5 s grace period with no deaths |
| Determinism | Zig PRNG, `reset(seed)`; counts come from Zig constants |
| Fast-forward | `stepMany(n, dt)` exposed; native Zig trainer runs 2 simulated hours (~432k ticks) in ~7 min at 2000 prey |
| Persistence | Top 8 genomes saved as `zig/trained-genome.js`; browser seeds 20% prey from them, 80% stay random |
| Render contract | 8-float `Float32Array` row + separate `Uint32Array` ids |

## Simulation model

### State ownership

Zig owns everything: positions, velocities, energy, age, generation, ids, genomes, RNG and stats. JS never writes agent state; it only reads views. Use SoA arrays for cache-friendly iteration and a uniform spatial hash grid (cell size ≈ perception radius) to avoid all-pairs neighbour scans.

### Movement and energy

Energy must be charged on **commanded thrust**, not net acceleration. Otherwise holding speed against drag would look like zero acceleration and be free:

```text
thrust = nn_output * max_accel
energy -= k * dot(thrust, thrust) * dt
energy += regen * dt
vel    += (thrust - drag * vel) * dt
pos    += vel * dt
```

Prey die once `energy <= 0`; reported energy is clamped to `[0, maxEnergy]` for rendering and fitness. During the 5 s grace period energy is floored so nobody dies. There is no side or ceiling clamp: `radialDrain(pos) = 0` for `|pos| < 50`, otherwise `10 + 50 * (|pos| - 50)`, subtracted every tick with no upper cap. Even just outside radius 50 a motionless prey loses more than the 3/s regen, and by radius 100 the drain is 2510/s. Predators ignore this drain. The only hard boundary is the floor at `y = -15`: crossing it clamps `y`, reflects `vel.y` with 0.5 damping and subtracts 70 energy from prey (predators just bounce). `respawn()` also clamps the child's `y` so it never starts below the floor.

### Neural network

18 inputs: own velocity (3), normalized energy (1), nearest predator relative position + velocity (6), average neighbour velocity (3), neighbour count (1), normalized distance from tank centre (1), previous thrust (3). Distance is 0 at the centre and 1 at radius 50.

Outputs are 3 thrust components in `[-1, 1]`, scaled by the prey's max acceleration. Weight count: `18*12 + 12 + 12*3 + 3 = 267`; about 134k MACs per tick for 500 fish — cheap.

### Predators

Scripted, not evolved in v1. Each tick: find nearest prey, compute a desired velocity toward it, and steer with a clamped acceleration. Predators have higher max speed and size, lower max acceleration, and a steering slew-rate limit so they turn more slowly. They do not have energy and cannot die.

### Predation and reproduction

If a predator is within `eatRadius` of a prey and its cooldown has expired: mark the prey dead, emit an `eaten` event, reset the cooldown, grant no energy to the predator (immortal), and immediately spawn a replacement prey.

The replacement chooses one **alive** prey as parent, copies its genome, mutates weights, and spawns near the parent with slight position/velocity jitter. `generation = parent.generation + 1`. Fitness can be accumulated survival time weighted by energy; selection is proportional to fitness among alive prey.

### Mutation defaults (tunable)

- Per weight: `p = 0.08` gaussian perturbation with `σ = 0.25`.
- Per weight: `p = 0.01` reset to uniform `[-1, 1]`.
- Clamp weights to `[-3, 3]`.
- Keep the best genome ever as stats/emergency seed only, **not** as a breeding source during normal live evolution.
- The native trainer additionally maintains an elite pool of 8 genomes; these are exported to `zig/trained-genome.js` and used only when starting a new browser run.

### Starting constants (to be tuned by headless runs)

| Constant | Starting value |
|---|---|
| prey max speed / max accel | 12 / 18 |
| predator max speed / max accel | 40 / 20 |
| drag | 0.8 /s |
| regen | 3.0 /s |
| acceleration cost `k` | 0.05 |
| free radius / drain at boundary / slope | 50 / 10 energy/s / 50 energy/s per metre |
| floor height / penalty | -15 / 70 energy per hit |
| eat radius / cooldown | 3.6 (up to ~6.48 behind) / 0.01 s |
| perception radius | 12 |
| grace period | 5 s |

## wasm ABI v3

Replaces the v1 exports (`alloc_agents`, `free_agents`, `step(offset, …)`). Export names must also be listed in `build.zig` under `export_symbol_names`.

```text
version()                    -> u32       // 3
prey_count()                 -> u32       // 2000
predator_count()             -> u32       // 10
reset(seed)                  -> void
step(dt)                     -> void
stepMany(n, dt)              -> void
render_ptr()                 -> usize     // Float32Array, count * 8
render_count()               -> u32
render_stride()              -> u32       // 8
ids_ptr()                    -> usize     // Uint32Array, count
stats_ptr()                  -> usize     // Float32Array, stride 8
stats_stride()               -> u32
event_ptr()                  -> usize     // Float32Array, stride 6
event_stride()               -> u32       // 6
event_count()                -> u32

elite_ptr()                  -> usize     // Float32Array, ELITE_COUNT * 267
elite_count()                -> u32       // 8
genome_len()                 -> u32       // 267
genome_input_ptr()           -> usize     // writable Float32Array for importing elites
reset_with_elites(seed, fraction) -> void // installs them, then seeds prey
```

### Render row (8 floats)

`x, y, z, dirX, dirY, dirZ, energy01, kind`

`kind`: 0 = prey, 1 = predator. Ids are a separate `Uint32Array` at `ids_ptr()`.

### Stats row (8 floats)

`time, maxGeneration, deaths, births, bestFitness, avgEnergy, preyAlive, eats`

### Event row (6 floats)

`type, id, x, y, z, parentId` — type `1` birth, `2` death, `3` eaten. Cleared each tick; intended for renderer VFX.

## JS bridge contract

`wasm.js` gets a new class API:

```js
const sim = await ZigSimulation.create({ seed: 1234 });
sim.prey;              // 2000, from wasm
sim.predators;         // 10, from wasm

sim.step(dt);          // one fixed tick, or sim.stepMany(5, dt)
sim.render;            // Float32Array view
sim.ids;               // Uint32Array view
sim.stats;             // Float32Array view
sim.events;            // Float32Array view
sim.elites;            // Float32Array view of current elite pool
sim.reset({ seed: 1235 });  // optional, trained by default
```

By default `create()`/`reset()` load `zig/trained-genome.js` into the input
buffer and call `reset_with_elites(seed, 0.2)`: 20% of prey
start as mutated clones of trained elites, 80% remain random. Pass
`trained: false` for a fresh random run, or change `trainedFraction`.

All views must be refreshed after any step because wasm memory growth detaches old typed arrays. `zig-demo.js` keeps working as a plain instanced-cone demo reading `render`/`ids`; teammates replace only that file with their own renderer.

## Headless training

`zig/src/trainer.zig` imports the same `sim.zig` and runs natively:

```bash
cd zig
zig build trainer             # build zig-out/bin/trainer
zig build train               # 432000 ticks, write trained-genome.js
./zig-out/bin/trainer --seed 1234 --ticks 432000 --out trained-genome.js
```

Progress is printed every `chunk` ticks (6000 by default = 100 simulated
seconds); `zig build train -Dseed=N -Dticks=N -Dchunk=N` overrides the defaults.
The top 8 genomes by fitness are
written as a JS module (~27 KB) with `meta` (including `preyCount` and
`predatorCount` from the same Zig constants) and `elites` exports. Native and
wasm builds share source but floating-point results may differ in the last
bits; regenerate the asset whenever simulation constants change.

## Implementation phases

1. Replace v1 ABI with v2 in `zig/src/sim.zig` and `build.zig`; update `wasm.js` and `zig-demo.js` accordingly.
2. Core movement: drag, thrust, acceleration cost, energy, radial drain, floor collision.
3. Spatial grid, scripted predators, predation/cooldown and respawn.
4. MLP inference, mutation, single-parent selection, grace period and seeded RNG.
5. Stats/events exports plus a headless Node test harness.
6. Tune constants from those runs.
7. Add the native trainer, elite pool persistence and browser import path.

## Verification

Headless Node script loads `zig/zig-out/bin/sim.wasm` directly and runs 10k–60k ticks with a fixed seed. Assert:

- population matches Zig's `prey_count()` + `predator_count()`;
- no NaN/Inf in positions, velocities, energies or weights;
- energy is finite and prey die at/below 0;
- births/deaths counters increase and events are well-formed;
- same seed produces the same snapshot hash;
- step time stays under ~8 ms for the Zig-defined population;
- `reset_with_elites()` is deterministic and keeps ids unique/population stable;
- `zig build train` produces a JS module with 8 × 267 finite floats.

## Risks and tuning knobs

- **Freeze strategy:** accel-only cost plus drag should indirectly punish speed. If fish still stop moving, add a minimum-cruise regen gate or make predators prefer moving prey.
- **Predator domination:** tune `eatRadius` and cooldown first; immediate respawn should keep the population stable.
- **Stagnation:** raise mutation rate if best energy stops improving; consider diversity injection only if needed.
- **Numerical blowups:** clamp weights, thrust, velocity and energy every tick; clamp `dt` in `step`.
- **Rendering flips:** expose a forward direction vector, not a rotation matrix; JS builds a quaternion with a fixed up vector.
- **ABI churn:** keep `version()` and the stride getters stable so the rendering team can work independently.

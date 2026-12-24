# NS-003 Sim scaffold: agent storage, params, createSim

Milestone: M1 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-002

## Goal

`createSim(params, seed)` exists with the API from CONTEXT.md. Agents are stored as a structure-of-arrays, `step()` only advances the clock.

## Context

Up to 5000 agents per sim, three sims at once. Typed arrays instead of objects: less garbage, and later directly passable to WebGL or WASM.

## Implementation

1. `agents.js`: `createAgents(capacity)` with
   - `Float32Array`: `x, y, heading, energy, age, odometer, tSinceSource, gSpeed, gSight, gDrunk, gSize`
   - `Uint8Array`: `job, carrying`
   - `Uint32Array`: `id`
   - `count`, `nextId`
   - `spawn(fields)` → index, sets `id = nextId++`
   - `remove(i)`: copies all fields from `count-1` to `i`, `count--`
2. `params.js`: `PARAMS = { s1, s2, s3 }` with `capacity`, `startCount` (50 / 500 / 500), `worldSize: 4000`, `fieldN: 256`, gene limits. Gene limits from the original: `drunk 1.0–3.5`, `sight 300–500`. Proposals: `speed 60–120` units/s, `size 0.8–1.2`. All other constants are added with their tickets.
3. `sim.js`: `createSim(params, seed)` creates `rng`, `agents`, `clock = { tick: 0 }`, spawns `startCount` agents in the nest (position uniformly distributed within the nest radius, heading random, genes uniform within their limits, job uniform). `step()` increments `clock.tick`, `stepMany(n)`, `reset(seed)`.
4. `sim.nest = { x: 0, y: 0, radius: 300, stock: 0, capacity: params.capacity }`.

## Files

New: `src/sim/agents.js`, `src/sim/params.js`, `src/sim/sim.js`, `src/sim/agents.test.js`.

## Done when

- [x] Test: `spawn` 3×, `remove(0)` → `count === 2`, index 0 now holds the values of the old index 2, including `id`
- [x] Test: `createSim(PARAMS.s2, 1)` and `createSim(PARAMS.s2, 1)` have identical `x` arrays
- [x] No dependency on `three` in `src/sim/` (`grep -r "three" src/sim` empty)

## Result

Files:

- new `src/sim/agents.js`: `createAgents(capacity)` with the typed arrays from the ticket, `count`, `nextId`, `capacity`, `spawn(fields)` (fields not passed are set to 0, because the slot may still contain old values of a removed agent), `remove(i)` swaps with the last index.
- new `src/sim/params.js`: `PARAMS.s1/s2/s3` with `capacity: 5000`, `startCount` 50/500/500, `worldSize: 4000`, `fieldN: 256`, `genes: { speed: [60, 120], sight: [300, 500], drunk: [1.0, 3.5], size: [0.8, 1.2] }`.
- new `src/sim/sim.js`: `createSim(params, seed)` with `rng`, `agents`, `nest`, `clock = { tick }`, `step()`, `stepMany(n)`, `reset(seed)`. Spawn in the nest: distance `radius·sqrt(u)` (uniform over the area), angle and heading in `[0, 2π)`, genes uniform within their limits, job `rng.int(3)`.
- new `src/sim/agents.test.js`: the two required tests, plus `step` only changes the clock and `reset(seed)` restores the start state.

Checked:

- `npm test` → `tests 6, pass 6, fail 0` (incl. NS-002).
- `grep -r "three" src/sim` → no hits (exit 1). `grep -rn "Math.random" src/sim` → no hits.
- Cross-check `createSim(PARAMS.s2, 1)`: `count 500`, max. distance to nest 299.9, jobs 147/174/179, `gSpeed` 60.0–119.8, `id` 0…499, seed 2 gives different positions.

Deviations / open:

- `capacity` is 5000 for all stations (upper limit from the context); the ticket names no value per station.
- `sim.field`, `sim.food`, `sim.stats` and `clock.day/dayProgress/isNight` from the CONTEXT API are still missing; they come with their tickets.
- `energy`, `age`, `odometer`, `tSinceSource`, `carrying` start at 0. Starting energy belongs in the life ticket.
- `spawn` does not check `capacity`. If the array is full, `count` runs past its length. The growth ticket should catch this.
- `reset` creates new arrays and objects. Renderers should therefore read `sim.agents` anew every frame and not keep a reference to it.

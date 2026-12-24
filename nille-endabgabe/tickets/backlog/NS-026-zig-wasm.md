# NS-026 Hot loops moved to Zig/WASM

> **Parked (24.12.2026).** Measurement in NS-023 recommends plain JS, and with NS-081 one of the two large sims disappears. Only start if NS-054 shows dropped frames caused by the sim.

Milestone: M3 · Category: sim · Priority: P2 (only if NS-023 requires it) · Size: L · Assignee: agent · Depends on: NS-023

## Goal

`updateField` and `moveAgents` run as Zig→WASM on the same memory areas. JS only calls them.

## Context

In `../../ha5/` there is a finished Zig/WASM sim (fish school, 2000 agents): `zig/build.zig`, `zig/src/sim.zig`, loader `wasm.js`, docs `zig-implementation.md`. Take over the build setup, memory layout (typed-array views on `memory.buffer`) and loader from there.
Only port what the gate shows to be slow. The rest stays JS.

## Implementation

1. `zig/` in `nille-endabgabe/` with `build.zig` modeled on the ha5 version (`wasm32-freestanding`, `ReleaseFast`).
2. Exports: `field_update(ptr, n, dt, tau0, tau1, tau2, diffuse)`, `agents_move(...)` on SoA pointers.
3. When WASM is active, the typed arrays from `agents.js` and `field.js` live as views in WASM memory (a factory function chooses the memory).
4. Randomness: stays deterministic. Either a Zig PRNG seeded from `sim.rng` per tick, or random numbers generated in JS beforehand and passed as an array.
5. Embed `.wasm` as Base64 (NS-024).
6. JS version stays as reference. The test compares both.

## Done when

- [ ] Test: JS and WASM path produce the same field after 1000 ticks (tolerance 1e-5, float order)
- [ ] Measurement as in NS-023, speed-up in the result
- [ ] Build runs via `file://`

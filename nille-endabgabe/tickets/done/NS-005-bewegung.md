# NS-005 Movement: sensors, wobble, world edge

Milestone: M1 · Category: sim · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-004

## Goal

Agents walk, follow pheromones via three sensors, wobble depending on the gene `gDrunk`, and stay in the world.

## Context

The original had the gene `drunkenness` (1.0–3.5): how strongly the walking direction varies at random. Pheromone following after Jones (Physarum) and Sebastian Lague (Ant Simulation): three sensors in front of the agent, left, centre, right. The channel weights depend on the state and come from NS-006. Here one parameter `weights = [w0, w1, w2]` per state is enough.

## Implementation

`movement.js`: `moveAgents(sim, dt)`, for each agent `i`:

1. Read sensors at `h + SA`, `h`, `h − SA` at distance `SO` (`sampleWeighted`).
2. Steer towards the stronger side (continuously, see Formulas).
3. Wobble: random turn proportional to `gDrunk`.
4. Target in sight (food or nest, comes from NS-006 as target position or `null`): turn towards the target at a limited rate.
5. Forward: `v = gSpeed` (job 2 speed scout: ×1.4), position and `odometer += v·dt`.
6. Edge: reflect at the boundary (see Formulas), clamp position.

Params: `SA = 0.5 rad`, `SO = 60`, `TURN = 3 rad/s`, `SEEK_TURN = 4 rad/s`, `DRUNK_K = 0.35`.

## Formulas

- Sensor steering: `h += TURN·dt·(F_L − F_R) / (F_L + F_C + F_R + ε)`, `ε = 1e-4`.
- Wobble as random walk: `h += DRUNK_K·gDrunk·sqrt(dt)·rng.gauss()`. `sqrt(dt)` makes the behaviour independent of `SIM_HZ`.
- Seek target: `Δ = atan2(sin(h_ziel − h), cos(h_ziel − h))`, `h += clamp(Δ, −SEEK_TURN·dt, SEEK_TURN·dt)`.
- Edge: left/right `h = π − h`, top/bottom `h = −h`.

## Files

New: `src/sim/movement.js`, `src/sim/movement.test.js`. Changed: `src/sim/sim.js`, `src/sim/params.js`.

## Done when

- [x] Test: agent with `gDrunk = 0`, without field and target, walks exactly straight
- [x] Test: pheromone trail to the right of the agent → agent turns right within 1 s
- [x] Test: after 10,000 ticks no agent is outside `[-2000, 2000]²`
- [x] Higher `gDrunk` gives measurably larger spread of end positions (test with 200 agents, same seed)

## Sources

- Jones 2010 (see NS-004): Sensor Angle, Sensor Offset, Rotation Angle
- Sebastian Lague, *Coding Adventure: Ant and Slime Simulations* (YouTube, 2021)
- Reynolds 1999, *Steering Behaviors For Autonomous Characters*, GDC. Seek and Wander

## Result

Files:

- new `src/sim/movement.js`: `moveAgents(sim, dt)` with the six steps from the ticket in this order (sensors, wobble, target, forward + `odometer`, reflect + clamp at edge). Heading is wrapped to `[−π, π]` at the end, so that it does not grow without bound with many reversals (`+π` in NS-006).
- new `src/sim/movement.test.js`: the four required tests.
- changed `src/sim/params.js`: `SA 0.5`, `SO 60`, `TURN 3`, `SEEK_TURN 4`, `DRUNK_K 0.35`, `speedScoutBoost 1.4`, `weights` per state (index = `carrying`): `[[0, 1, 2], [1, 0, 0]]` (values from NS-006).
- changed `src/sim/sim.js`: `sim.target = { active, x, y }` (typed arrays, length `capacity`) as target interface for NS-006; `step` calls `moveAgents` before `updateField`.
- changed `src/sim/agents.test.js`: the NS-003 test "step advances the clock only" checked that `x` does not change. That no longer holds; the test now only checks the clock.

Checked:

- `npm test` → `tests 13, pass 13, fail 0`.
- Straight: `gDrunk 0`, heading 0.3, 300 ticks → heading bit-identical, `y/x = tan(0.3)` to 1e-5, `odometer = 800`.
- Trail on the right (band at `y ∈ [−100, −20]`): after 30 ticks heading < −0.1.
- 10,000 ticks s2 (field n = 64 for speed): 0 agents outside, checked every tick; max. |x|,|y| = 2000, so the edge is really reached.
- Spread (std. of end positions around the centroid, 200 agents, heading 0, same seed): after 1 s `gDrunk 1` → 16.1, `gDrunk 3.5` → 44.5.

Deviations / open:

- The spread test measures after 1 s, not after a longer time. After 10 s the ratio flips (412.8 vs 360.7): strongly wobbling ants lose their direction so fast that they stay close, weakly wobbling ones spread far apart. For balancing (NS-016) this means: high `gDrunk` = small search radius.
- Job factor for speed scouts as param `speedScoutBoost` instead of hard-coded, so the sweep can find it.

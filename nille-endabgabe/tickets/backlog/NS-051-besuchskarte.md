# NS-051 Trail memory: visit map

Milestone: M6 · Category: sim · Priority: P2 · Size: S · Assignee: agent · Depends on: NS-016

## Goal

Every sim remembers where its agents have ever walked. This is the material for the final image: "what each version left behind".

## Context

The pheromone field evaporates within seconds and only shows the present. For the before-and-after comparison (concept, conclusion) a map without evaporation over the whole run is needed.

The final image (NS-052) first uses the live pheromone field. This ticket is only needed if the roads are too faint there.

## Implementation

- `sim.visits = Float32Array(n·n)`, same resolution as the field.
- Per tick and agent: `visits[cell] += 1`. Costs as much as one deposit.
- `reset` clears the map.
- Helper `visitsToBytes(sim, out)`: logarithmically normalized (formula) into a `Uint8Array` for a texture.

## Formulas

`v = log(1 + V) / log(1 + V_max)`. Log, because the roads are walked thousands of times more often than the rest. Linear would only show the road.

## Files

Changed: `src/sim/sim.js`, `src/sim/field.js` or new `src/sim/visits.js`, test.

## Done when

- [ ] Test: sum of the map = number of agent ticks
- [ ] Debug viewer shows the map on key press `V` (screenshot)

# NS-092 Night is visible on the soil

Milestone: M5 · Category: look · Priority: P1 · Size: S · Assignee: agent · Depends on: –

## Goal

In station 3 the viewer sees when it is night, the rule that sends the ants home.

## Context

Night shapes behaviour and energy cost in the sim, but the light in station 3 never changes. A day lasts 6 s and the night 35 % of it, so a full blackout would flicker.

## Implementation

1. `src/look/lights.js`: sun intensity and colour follow `sim.clock.dayProgress` on a smooth curve. Night is dimmer and cooler, never dark (start: 65 % intensity).
2. Haze and background follow the same value.
3. Stations 1 and 2 stay unchanged.

## Done when

- [ ] Screenshots at noon and midnight, same camera
- [ ] 20 s video: the change is noticeable and does not flicker
- [ ] No frame rate loss

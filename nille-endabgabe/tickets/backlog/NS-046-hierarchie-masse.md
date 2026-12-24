# NS-046 Image hierarchy: dial back the crowd

> **Parked (24.12.2026).** Depth of field (NS-044) and the calmer ant colours (NS-083) probably solve this. Only start if the portrait is still restless afterwards.

Milestone: M5 · Category: look · Priority: P2 · Size: S · Assignee: agent · Depends on: NS-044

## Goal

In station 3 it is clear at a glance where to look: hero, then 3–5 secondary figures, then the crowd.

## Context

Concept, legibility: "Hierarchy: 1 main figure, then 3–5 secondary figures, then the crowd. The crowd is blurred, small or desaturated." The blur is done by NS-044. Here it is only about color, and only if the blur is not enough. **Evaluate after NS-044 whether this ticket is needed at all.**

## Implementation

- Uniform `uHeroPos` in the ant shader. Saturation and brightness fall with distance to the hero: `k = smoothstep(R0, R1, distance(worldPos, uHeroPos))`, `color = mix(color, vec3(luma(color)), 0.5·k)`, `color *= 1.0 − 0.2·k`.
- `R0 = 1.0`, `R1 = 6.0`. Only active while the director has `focus: 'hero'`, otherwise softly back to 0.

## Done when

- [ ] A/B screenshot
- [ ] Philipp decides whether it stays

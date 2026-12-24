# NS-052 Final image: one colony, two worlds

Milestone: M6 · Category: director · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-082, NS-041, NS-106 · ⚠ NS-106

## Goal

The camera rises from the nest until it looks straight down on the colony. The wave of the metamorphosis runs back and stops in the middle: on the left the flat picture of 2024, on the right the world of today. Same ants, same roads, same moment. An ant that crosses the line changes its form.

## Context

Replaces the three plates side by side. Since stations 2 and 3 share one sim (NS-081), the comparison is not a claim any more but directly visible. It costs almost nothing, because the mask already exists (NS-082).
At the left edge of the picture lies station 1 from 2022, small, with an empty plane and flat lines: that colony died out.

## Implementation

- `morph.js`: second mode `uSplit`, a straight line through the nest instead of a circle. `w = smoothstep(−uBand, uBand, x − uSplit)`. `uSplit` moves from `−15 − uBand` to `0` in 5 s, so everything starts in today's state.
- Haze (NS-087) recedes while rising, so that station 1 becomes visible. Hide the outer ring of ground on the flat side.
- Depth of field and ambient occlusion off.
- Hold 6 s, then fade (NS-042) and new seed (NS-053).
- Nothing else: no histograms, no additional text. NS-088 has already shown the genes.
- If the roads are too faint from above: switch to the visit map (NS-051).

## Files

New: `src/director/finale.js`. Changed: `src/render/morph.js`, `src/director/path.json`.

## Done when

- [ ] A road runs visibly across the line: glowing on the left, trodden on the right
- [ ] Close-up of the line: an ant crosses it and changes its form
- [ ] Understandable without explanation (test: someone who does not know the project)
- [ ] Two seeds side by side: visibly different final images

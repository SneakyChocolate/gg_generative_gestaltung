# NS-052 Comparison image at the end

Milestone: M6 · Category: director · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-051, NS-106 · ⚠ NS-106

## Goal

At the end of the ride all three stations are seen side by side from above; each shows what it has left behind: trails and the final distribution of genes. Before and after at a glance.

## Context

Concept, conclusion: "After the three stations, the camera rises and shows all three stations side by side from above. What each version left behind is visible: movement or pheromone trails and the final distribution of the stats."
**How exactly this looks is open** and will be decided by Philipp in NS-106. Start this ticket only once a sketch or description exists there. The default below is a proposal.

## Implementation (default proposal)

- When the last keyframe is reached, over 2 s the visit map (NS-051) fades in on each station, in the style of that station:
  - S1: dark green circle density on green ground
  - S2: white-blue heatmap
  - S3: trails in the ground stronger (switch `uTrail` to the visit map)
- Under each station a small histogram per gene (from `stats.histogram`), as a flat panel in the style of station 1, so the distributions can be compared.
- The ants keep walking but become half transparent.

## Files

New: `src/director/finale.js`. Changed: station renderers (toggle map/field).

## Done when

- [ ] Image from above: all three legacies readable without explanation (test: someone who does not know the project)
- [ ] Two seeds side by side: visibly different final images

# NS-099 Leaf veins that grow by rules

Milestone: M6 · Category: render-s3 · Priority: P2 · Size: M · Assignee: agent · Depends on: –

## Goal

The large leaves get a real vein network, grown by an algorithm from the seed. Every run has its own leaf.

## Context

`createLeafTexture()` in `surroundings.js` draws straight side veins with a sine and fakes the fine net with noise. The large leaves are often lit from behind, where veins are the main thing you see.

This also fits the theme. Veins growing towards sources are a second system in which a network emerges from local rules, next to the ant roads.

## Implementation

1. Place growth sources (auxin) at random inside the leaf outline, with a minimum distance.
2. In each step every source pulls the nearest vein node. Nodes that are pulled grow one step in the mean direction.
3. A source disappears when a vein gets close enough. Repeat until none is left.
4. Vein width from the tips to the base with the pipe model.
5. Draw the veins into the existing alpha channel and the relief of the leaf texture. Shader and normal map calculation stay as they are.
6. Only the open, tree-like pattern. Closed loops are a separate variant in the paper and not needed.
7. One texture per run, computed with the seed while loading.

## Formulas

- Growth: `n = normalize(Σ (s − v) / |s − v|)`, `v' = v + D · n`
- Pipe model: `r_parent³ = Σ r_child³`

## Files

New: `src/render/station3/venation.js` with test. Changed: `surroundings.js`.

## Done when

- [ ] Test: same seed gives the same veins, every node is connected to the base
- [ ] Leaf against the light, seeds 1 and 7, before and after
- [ ] At most 150 ms extra at restart (the picture already stands still for about half a second)

## Sources

- Runions, Fuhrer, Lane, Federl, Rolland-Lagan, Prusinkiewicz (2005): Modeling and visualization of leaf venation patterns. ACM TOG 24(3), 702–711, SIGGRAPH. <https://www.algorithmicbotany.org/papers/venation.sig2005.html>

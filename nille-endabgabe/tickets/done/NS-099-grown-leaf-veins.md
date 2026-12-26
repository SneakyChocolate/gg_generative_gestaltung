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

- [x] Test: same seed gives the same veins, every node is connected to the base
- [x] Leaf against the light, seeds 1 and 7, before and after
- [x] At most 150 ms extra at restart (the picture already stands still for about half a second)

## Sources

- Runions, Fuhrer, Lane, Federl, Rolland-Lagan, Prusinkiewicz (2005): Modeling and visualization of leaf venation patterns. ACM TOG 24(3), 702–711, SIGGRAPH. <https://www.algorithmicbotany.org/papers/venation.sig2005.html>

## Result

Leaf veins, before (left) and after (right), against the light, seeds 1 and 7: ![Leaf veins](../img/NS-099-veins.jpg)

**What changed**

- `src/render/station3/venation.js` (new): space colonization in the shape of the leaf. The veins grow in order: midrib, one side vein per lobe and side, then a net in four source densities (minimum distance 0.07 down to 0.0056 of the leaf length). A grid finds the sources near each new node. Widths follow the pipe model with exponent 3.
- One addition to the formula: a source chooses its node by distance plus a share of the path length to the base (Rodkaew et al. 2003). Without it, veins on a finished leaf branch off at right angles.
- `surroundings.js`: `createLeafTexture(seed)` draws the net into the alpha channel and the relief. The fine veins show almost only as colour, the thick ones also as relief. The texture is now 512 × 1024 instead of 256 × 512; the noise for spots and grain is still computed at the old resolution. Own random stream, so positions of leaves, moss and plants do not shift.
- Extra request, same file: moss mounds, twigs and outer rocks use `createStoneMaterial()`, and the mounds have a mottled moss green instead of smooth grey-brown.

**Checked**

- `node --test src/render/station3/venation.test.js`: 4 of 4 pass (same seed, connection to the base, pipe model, net covers the leaf and stays inside the outline).
- Leaf texture in Chrome, seed 1, first call after loading, two runs each: before 48 and 49 ms, after 142 and 144 ms, so about 95 ms extra. Measured while other programs were running.
- Screenshots of seeds 1 and 7 from close up, against the light, from above and from two ride cameras. Moss, twig and rock with seed 2.

**Open**

- Striped shadows on leaf areas at a flat angle to the sun. They were there before and do not come from the texture.
- All leaves of one run share one texture, so they have the same veins.

## Accepted (25.12.2026)

The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

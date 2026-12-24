# NS-110 Sources: terrain noise and Poisson disk

Milestone: M3 · Category: research · Priority: P2 · Size: S · Assignee: human · Depends on: – · Before: NS-031, NS-033

## Sources

- Inigo Quilez, *Domain Warping*: https://iquilezles.org/articles/warp/
- Inigo Quilez, *fBM*: https://iquilezles.org/articles/fbm/
- Robert Bridson 2007, *Fast Poisson Disk Sampling in Arbitrary Dimensions*, SIGGRAPH Sketches (1 page)

## What to look for

- Domain warping: which offsets and strengths give "organic" instead of "smeared"?
- Bridson: why is the distribution more natural than pure randomness? (Good for the talk: random vs. rule)

In short, both have already been used in ha5 (`ha5/noise.js`).

## Result

Note in `ressources/papers/terrain-poisson.md`.

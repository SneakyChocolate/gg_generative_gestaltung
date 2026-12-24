# NS-105 Decision: fix the rule system

Milestone: M1 · Category: decision · Priority: P0 · Size: S · Assignee: human (with Claude) · Depends on: NS-102, NS-103 · Before: NS-006, NS-011, NS-013

## Goal

The open rule questions are decided before the agents build them. The rule must be explainable in one sentence.

## Questions (default in brackets)

1. Do only porters carry food, and scouts only mark? (yes, as in the original)
2. Do ants eat directly at the pallet, from the nest store at dawn, or both? (both)
3. Is the cost model `C0·size^0.75 + C1·size·v² + C2·sight` ok? (yes)
4. Genes: `speed`, `sight`, `drunk`, `size`, `job`. Is anything missing? The concept still mentions "trail strength" and "curiosity". (no, leave it: less is more legible)
5. Reproduction asexual or with two parents? (asexual)
6. Age limit ~10 days? (yes, otherwise there are no generations)
7. Station 1: does it follow pheromones, or does it lay them only for looks? (only looks)
8. Stations 1 and 2: rebuild the original logic, or only cite the style? (same new sim, different parameters, original only as style)

## Result

Enter the answers here, adjust the affected tickets (remove ⚠), update the concept section "rule system".

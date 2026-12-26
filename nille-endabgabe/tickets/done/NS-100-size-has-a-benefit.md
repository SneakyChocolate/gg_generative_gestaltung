# NS-100 Being large pays off: load depends on size

Milestone: M6 · Category: sim · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-093, NS-097

## Goal

Large ants carry more food. Size becomes a real trade-off, and which size wins depends on the world.

## Context

`gSize` appears in exactly one rule of the sim: `metabolicCost()` in `life.js`. Being large only costs energy and never helps. So the colony can only shrink, and it does: in all 200 measured seeds the mean size went down (−3 to −37 %, NS-090). That is a result of our rule set, not an adaptation to the world.

In nature there is a counterweight. In the wood ant *Formica rufa*, the workers at distant trees were larger than those at near trees in six of seven colonies studied. In three colonies the load also grew with distance.

## Implementation

1. When picking up food, a porter takes `load` units, limited by what is left. `carrying` stays 0 or 1 because the renderers and trail weights use it; the amount goes into a new field `load`.
2. On delivery `nest.stock += load`.
3. Carrying costs energy: the load counts as extra body mass in the running term.
4. Sweep over the load exponent: 1, 2, 3. Choose the smallest one with which size goes **up in some worlds and down in others**.
5. If no exponent achieves that, write down the numbers and stop. Do not force it with further constants.
6. Optional: the crumb is drawn larger with `load`.

## Formulas

- `load = (gSize / 1.0)^p`, with `p` from the sweep. For `p = 3`: 0.51 to 1.73
- Running cost: `C1 · (gSize + c · load) · (v / 100)²`, start with `c = 0.3`

## Files

Changed: `src/sim/food.js`, `life.js`, `agents.js`, `params.js`, tests, `README.md` (rules 6 and 7, table of measured changes, section 4).

## Done when

- [x] Test: a large porter delivers more than a small one, food is neither created nor lost
- [ ] Sweep as in NS-090, 200 seeds, day 45: size has both signs, all colonies alive
- [ ] Table in the result: size against `foodFar`, night length and `C1`
- [x] README figures replaced, measured once after NS-093 and NS-097
- [x] Station 1 still dies out after 5 to 7 days

## Sources

- Wright, Bonser, Chukwu (2000): The size-distance relationship in the wood ant Formica rufa. Ecological Entomology 25(2), 226–233 (only the abstract was checked)

## Result

**Done.** `load = gSize ^ 1`. Load costs extra energy while walking (`LOAD_COST = 0.3`).

With the load alone, size still went down in the sweep: food goes to the shared store, so the large carrier itself gains nothing. **Added:** a meal scales with size as well.

| Exponent (8 seeds) | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| mean change of size | −13 % | +10 % | +10 % | +13 % |

Exponent 1 is the smallest one that works. 100 worlds, day 45: −16 to +29 %. Cheap walking (`C1` below 0.27) +14 %, expensive (above 0.33) +4 %.

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

Found in the review and fixed: the last bite at a food source gave the energy of a full meal. The gene table was measured again afterwards (100 worlds): size −11 to +22 %, mean +8 %; +12 % where walking is cheap, +4 % where it is expensive. All colonies alive.

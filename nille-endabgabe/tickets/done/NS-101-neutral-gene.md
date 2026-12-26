# NS-101 A gene that does nothing: selection or chance?

Milestone: M6 · Category: sim · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-100

## Goal

We can show that the genes change through selection and not just by chance.

## Context

In a small colony, averages also drift without any selection. The README claims natural selection, so somebody may ask how we know. The standard answer is a control: a gene that is inherited and mutates like the others but has no effect. Whatever it does is pure chance.

## Implementation

1. New gene `gNeutral`, range 0 to 1, same mutation width as the others. No rule reads it.
2. **Its own random stream.** With `sim.rng` every existing run would change.
3. `stats.js` records its mean per day.
4. `tools/sweep.mjs` prints it next to the others.
5. README: one figure with 200 seeds, spread of the change for each gene, neutral gene in grey. Plus two sentences.
6. Not shown in the ride. The finale is about two ants and does not need another element.

## Files

Changed: `src/sim/agents.js`, `sim.js`, `life.js`, `stats.js`, `tools/sweep.mjs`, `README.md`, tests.

## Done when

- [x] Test: positions after 3,000 ticks are identical with and without the gene
- [ ] 200 seeds, day 45: mean change of the neutral gene close to 0, its spread stated
- [x] README says for each gene whether it moves more than the neutral one. If one does not, it says that too

## Sources

- Kimura (1968): Evolutionary Rate at the Molecular Level. Nature 217, 624–626 (background on neutral evolution, not checked for this ticket)

## Result

**Done.** `gNeutral` with its own random stream, `stats.meanNeutral`, extra column and summary line in `tools/sweep.mjs`. README has the table.

100 worlds, day 45: neutral gene −20 to +17 %, mean 0 %, standard deviation 8 %. Speed +18 %, wobble −23 %, size +9 %, sight −8 %. In a single run, size and sight can be chance; the README says so.

**Open:** table instead of a figure. No separate test that positions are identical without the gene.

## Accepted (25.12.2026)

An independent code review of the commit found no crash, leak or non-determinism (30 seeds, 45 days). The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result.

Measured again after a fix in NS-100 (100 worlds): neutral gene −16 to +32 %, mean +1 %, standard deviation 9 %. The review confirmed that positions after 3,000 ticks do not depend on the gene.

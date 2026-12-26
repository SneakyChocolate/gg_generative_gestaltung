# NS-110 🧑 Research and decision: how far should the biology go?

Milestone: M6 · Category: research · Priority: P1 · Size: M · Assignee: human · Depends on: –

## Goal

A decision whether one of the three ideas below gets built, or is only named as a simplification in the README.

## Context

NS-100 and NS-101 repair the existing rules and do not depend on this ticket. The ideas here change the model itself. The assignment asks for one strong idea instead of many mechanisms, so **at most one** of them should be built.

The biggest gap: in our sim every worker has children. In real wood ants the queens lay the eggs, and workers normally do not reproduce. Selection therefore mostly acts on whole colonies, not on single workers.

## Options

| | Idea | What you would see | Effort | Risk |
|---|---|---|---|---|
| A | Keep the model, explain the simplification in the README | nothing | S | none |
| B | **Jobs by response threshold.** Each ant inherits how strongly it reacts to an empty store. Replaces the 50 % dice roll for the job (`P_JOB`) | the colony sends out more porters when food is short | M | balance |
| C | **Colonies compete.** Two or more nests with queens, selection between colonies | two peoples, one wins | L | new balance, second nest, late in the project |

**Recommendation:** A now, and B only if NS-093, 097 and 100 are finished by about 20.01. B replaces a dice roll with a rule, which is what the assignment asks for. C is a new project.

## To do

- [ ] Read Bonabeau 1996 (B) and Gordon 2013 (A, C); look at Fitzpatrick 2007
- [x] Decide A, B or C and write the reason here
- [x] For B: have Claude write a ticket (not needed)

## Questions while reading

- Bonabeau: what does the threshold formula look like, and what is the stimulus in our case (empty store, hungry ants)?
- Gordon: what exactly is inherited from colony to colony?
- Fitzpatrick: rare types have an advantage. Could two job types stay stable side by side in our colony?

## Sources

- Bonabeau, Theraulaz, Deneubourg (1996): Quantitative study of the fixed threshold model for the regulation of division of labour in insect societies. Proc. R. Soc. Lond. B 263, 1565–1569
- Gordon (2013): The rewards of restraint in the collective regulation of foraging by harvester ant colonies. Nature. <https://www.nature.com/articles/nature12137>
- Fitzpatrick, Feder, Rowe, Sokolowski (2007): Maintaining a behaviour polymorphism by frequency-dependent selection on a single gene. Nature 447, 210–212. <https://www.nature.com/articles/nature05764.pdf>

## Decision (25.12.2026, delegated to Claude by the author)

**Option A.** The model stays, the README names the simplification (section 3, "Vereinfachung").

- The scene is shown for about two and a half minutes. Nobody would see option B: the job is only a colour accent, and the 50 % dice roll already gives a mix of jobs.
- B changes the balance. The gene table from 100 worlds would have to be measured again for an effect outside the picture.
- C is a new project.

The reading (Bonabeau, Gordon, Fitzpatrick) was **not** done and is not cited in the README. It is only worth doing if the topic is continued after the submission.

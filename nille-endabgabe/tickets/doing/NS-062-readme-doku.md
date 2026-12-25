# NS-062 README and docs for the rule system

Milestone: M7 · Category: docs · Priority: P0 · Size: M · Assignee: agent + human · Depends on: NS-052

## Goal

A README with which the lecturer understands the work without a talk: idea, rule system, what is random and what is fixed, sources, operation.

## Context

The assignment explicitly asks for: starting material, what stays and what changes, rules, relationships, chance vs. law, change over time. The concept already answers most of this (`../ressources/konzept.md`). The paper notes are in `../ressources/papers/`.

## Implementation

Sections:

1. Idea in 3 sentences + one still per station
2. Starting material: own project Natural Selection (2022 → 2024 → today), link to the repo
3. Rule system in one diagram + max. 10 sentences (sensors, pheromones, energy, day/night, inheritance)
4. Random vs. fixed (table from the concept, updated)
5. Operation: opening, debug keys, `?seed=`
6. Technology: Three.js, sim in JS (or WASM), performance numbers from NS-023
7. Sources: all papers with one line each on what they were used for
8. What is new compared to the original (selection fully for the first time)

**Human** writes sections 1 and 2 themselves or revises them. Personal voice.

Also explain: which gene shapes which body part (table from NS-084), that the finale doubles the difference (NS-088), and why there is no predator (NS-071).

## Done when

- [ ] README in the ZIP, images embedded or next to it
- [ ] Proofread by someone who does not know the project

## Result

`README.md` (German, sections 1–8 as listed, plus gene table, doubling, 2.5× ants, no predator) and `readme/` (three stills as JPEG, rule diagram `regeln.svg`), together under 300 kB.

**Checked:** rules, numbers, keys and URL parameters against `src/`; `npx vite build` passes, `npm test` 35/35; stills from `dist/index.html?seed=1` over `file://` (Chrome, Metal); diagram rendered in Chrome; image links resolve. Selection direction and station 1 extinction rechecked in Node for seeds 1–8 (without the rock obstacles). Performance numbers are taken from NS-044 and NS-054, not measured again.

**Open**
- Human: sections 1 and 2 are marked as drafts and need rewriting in their own voice.
- Human: whether the grading point for flight/hunting applies (`ressources/task.md` lists it, the README does not mention it).
- Proofreading by someone who does not know the project.

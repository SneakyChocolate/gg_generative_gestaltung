# Board

As of: 2026-12-20 · Status: everything in `backlog/` · ⚠ = open decision to settle beforehand · 🧑 = human

## Critical path

```
NS-001 → 002 → 003 → 004 → 005 → 006 → 011 → 012 → 013 → 015 → 016 → 021 → 022 → 023 (Gate)
      → 031 → 035 → 036 → 037 → 039 → 041 → 044 → 053 → 054 → 061 (Abgabe)
```

Anything on the path that slips delays the submission. Anything beside it has slack.

## Two lanes

- **Sim lane** (`src/sim/`): NS-002 to 016, 034, 051. Work through them one after another, not in parallel: the tickets share `sim.js` and `params.js`.
- **Render lane** (`src/render/`, `src/look/`, `src/director/`): Can run in parallel with the sim lane once NS-009 is done. NS-031 (terrain) and NS-035 (low-poly ant) depend only on NS-009 and can be pulled forward.

---

## M1 Foundation · 21.12.–27.12.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-001](backlog/NS-001-vite-projekt.md) | Vite project and folder structure | infra | P0 | S | agent | – |
| [NS-002](backlog/NS-002-seed-rng.md) | Seedable randomness | sim | P0 | S | agent | 001 |
| [NS-003](backlog/NS-003-sim-geruest.md) | Sim scaffold: agent storage, params | sim | P0 | M | agent | 002 |
| [NS-004](backlog/NS-004-pheromonfeld.md) | Pheromone field as grid | sim | P0 | M | agent | 003 |
| [NS-005](backlog/NS-005-bewegung.md) | Movement: sensors, stumbling, edge | sim | P0 | M | agent | 004 |
| [NS-006](backlog/NS-006-futter-nest-sammeln.md) | Nest, food, gathering states ⚠ | sim | P0 | M | agent | 005, 105 |
| [NS-007](backlog/NS-007-headless-runner.md) | Headless runner, determinism | infra | P0 | S | agent | 006 |
| [NS-008](backlog/NS-008-debug-viewer.md) | Debug viewer with controls | infra | P1 | S | agent | 006 |
| [NS-009](backlog/NS-009-szenen-geruest.md) | Scene scaffold, fixed tick | infra | P0 | S | agent | 003 |
| [NS-010](backlog/NS-010-aufnahme-skript.md) | Recording script | infra | P1 | S | agent | 001 |
| [NS-101](backlog/NS-101-mail-dozent.md) | 🧑 Mail lecturer: stack + flight/hunt | decision | P0 | S | human | – |
| [NS-102](backlog/NS-102-paper-deneubourg.md) | 🧑 Paper Deneubourg 1990 | research | P1 | S | human | – |
| [NS-103](backlog/NS-103-paper-reynolds-lague.md) | 🧑 Reynolds 1999 + Lague | research | P1 | S | human | – |
| [NS-104](backlog/NS-104-paper-jones-physarum.md) | 🧑 Paper Jones 2010 | research | P1 | S | human | – |
| [NS-105](backlog/NS-105-entscheidung-regelsystem.md) | 🧑 Define rule system | decision | P0 | S | human | 102, 103 |

**Waves (what can run at the same time):**

1. NS-001 · 🧑 NS-101, 102, 103, 104
2. NS-002, NS-010
3. NS-003
4. NS-004, NS-009 · 🧑 NS-105
5. NS-005
6. NS-006
7. NS-007, NS-008

**End of M1:** Sim runs in the terminal and in the debug viewer, roads form. Video `videos/m1.mp4`.

## M2 Rule system + station 1 · 28.12.–03.01.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-011](backlog/NS-011-energie-stoffwechsel.md) | Energy, metabolism, death ⚠ | sim | P0 | M | agent | 006, 105 |
| [NS-012](backlog/NS-012-tag-nacht.md) | Day-night cycle | sim | P0 | S | agent | 011 |
| [NS-013](backlog/NS-013-fortpflanzung-mutation.md) | Feeding, reproduction, mutation ⚠ | sim | P0 | M | agent | 012, 105 |
| [NS-014](backlog/NS-014-futter-nachwachsen.md) | Food regrows | sim | P1 | S | agent | 006 |
| [NS-015](backlog/NS-015-statistik.md) | Statistics per day | sim | P0 | S | agent | 013 |
| [NS-016](backlog/NS-016-balancing-sweep.md) | Balancing: sweep + presets | sim | P0 | M | agent | 015 |
| [NS-017](backlog/NS-017-station1-renderer.md) | Station 1: circles only | render-s1 | P0 | M | agent | 009, 016 |
| [NS-018](backlog/NS-018-diagramme.md) | Chart panels | render-s1 | P0 | M | agent | 015, 017 |

**Can run in parallel:** pull NS-031 and NS-035 forward from M4 (render lane).
**End of M2:** selection visible in the charts, station 1 done. Video `videos/m2.mp4`.

## M3 Station 2 + performance gate · 04.01.–10.01.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-021](backlog/NS-021-station2-feld.md) | Station 2: field and grid | render-s2 | P0 | M | agent | 009, 016 |
| [NS-022](backlog/NS-022-station2-agenten.md) | Station 2: agents, nest, food | render-s2 | P0 | S | agent | 021 |
| [NS-023](backlog/NS-023-performance-gate.md) | Performance measurement + gate | infra | P0 | M | agent + 🧑 | 022 |
| [NS-024](backlog/NS-024-singlefile-build-test.md) | Test submission build early | infra | P0 | S | agent | 022 |
| [NS-025](backlog/NS-025-sim-worker.md) | Sims in Web Worker (only after gate) | infra | P2 | M | agent | 023 |
| [NS-026](backlog/NS-026-zig-wasm.md) | Zig/WASM (only after gate) | sim | P2 | L | agent | 023 |
| [NS-107](backlog/NS-107-moodboard-fotos.md) | 🧑 Moodboard + macro photos | research | P1 | M | human | – |
| [NS-108](backlog/NS-108-recherche-insektengang.md) | 🧑 How do ants move? | research | P1 | S | human | – |
| [NS-110](backlog/NS-110-paper-terrain-poisson.md) | 🧑 Quilez + Bridson | research | P2 | S | human | – |

**End of M3:** Gate decided, build runs via `file://`. Video `videos/m3.mp4`.

## M4 Station 3 rough build · 11.01.–17.01.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-031](backlog/NS-031-terrain.md) | Terrain: height and mesh | render-s3 | P0 | M | agent | 009 |
| [NS-032](backlog/NS-032-boden-material.md) | Ground material: soil | look | P0 | M | agent | 031, 107 |
| [NS-033](backlog/NS-033-streuung-steine-nadeln.md) | Stones, needles, plants | render-s3 | P1 | M | agent | 031 |
| [NS-034](backlog/NS-034-hindernisse.md) | Obstacles in the sim | sim | P1 | S | agent | 033 |
| [NS-035](backlog/NS-035-lowpoly-ameise.md) | Low-poly ant | render-s3 | P0 | M | agent | 009 |
| [NS-036](backlog/NS-036-laufanimation.md) | Walk animation: tripod gait | render-s3 | P0 | M | agent | 035, 108 |
| [NS-037](backlog/NS-037-ameisen-ausrichten-gene.md) | Alignment + genes visible | render-s3 | P0 | M | agent | 031, 036 |
| [NS-038](backlog/NS-038-spuren-im-boden.md) | Pheromone trails on the ground | look | P1 | M | agent | 032, 021 |
| [NS-039](backlog/NS-039-hero-ameise.md) | Hero ant | render-s3 | P0 | M | agent | 037 |

**End of M4:** Whole sequence in 3D, look still raw. Video `videos/m4.mp4`.

## M5 Look + dramaturgy · 18.01.–24.01.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-041](backlog/NS-041-kamera-director.md) | Camera director | director | P0 | M | agent | 009 |
| [NS-042](backlog/NS-042-untertitel-blenden.md) | Subtitles and fades | director | P1 | S | agent | 041 |
| [NS-043](backlog/NS-043-licht-schatten-tonemapping.md) | Light, shadows, tone mapping | look | P0 | M | agent | 037 |
| [NS-044](backlog/NS-044-postprocessing-tiefenschaerfe.md) | Postprocessing + depth of field | look | P1 | M | agent | 041, 039 |
| [NS-045](backlog/NS-045-bloom.md) | Bloom, subtle | look | P2 | S | agent | 044 |
| [NS-046](backlog/NS-046-hierarchie-masse.md) | Scale back crowd | look | P2 | S | agent | 044 |
| [NS-106](backlog/NS-106-entscheidung-vergleichsbild.md) | 🧑 Decide comparison image | decision | P1 | S | human | 051 |

**End of M5:** Video you can show to strangers. `videos/m5.mp4`.

## M6 Wrap-up + feature freeze · 25.01.–31.01.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-051](backlog/NS-051-besuchskarte.md) | Visit map | sim | P1 | S | agent | 016 |
| [NS-052](backlog/NS-052-vergleichsbild.md) | Comparison image ⚠ | director | P1 | M | agent | 051, 106 |
| [NS-053](backlog/NS-053-neustart-seed.md) | Restart, new seed, warm-up | director | P0 | S | agent | 042 |
| [NS-054](backlog/NS-054-dauertest.md) | Endurance test 30 min | infra | P0 | S | agent | 053 |

**31.01.: Feature freeze.** After that, bugs only.

## M7 Submission · 01.02.–07.02.

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-061](backlog/NS-061-abgabe-zip.md) | Build ZIP + test on another machine | infra | P0 | S | agent + 🧑 | 054 |
| [NS-062](backlog/NS-062-readme-doku.md) | README + rule system docs | docs | P0 | M | agent + 🧑 | 052 |
| [NS-109](backlog/NS-109-vortrag.md) | 🧑 Presentation | docs | P1 | M | human | 062 |

## Optional

| ID | Title | Cat. | Prio | Size | Assignee | Depends on |
|---|---|---|---|---|---|---|
| [NS-071](backlog/NS-071-spinne-raeuber.md) | Spider as predator | sim + render-s3 | P2 (P1 after NS-101) | L | agent | 101, 037 |

---

## By category

| Category | Tickets |
|---|---|
| sim | 002, 003, 004, 005, 006, 011, 012, 013, 014, 015, 016, 026, 034, 051 |
| infra | 001, 007, 008, 009, 010, 023, 024, 025, 054, 061 |
| render-s1 | 017, 018 |
| render-s2 | 021, 022 |
| render-s3 | 031, 033, 035, 036, 037, 039 |
| look | 032, 038, 043, 044, 045, 046 |
| director | 041, 042, 052, 053 |
| research 🧑 | 102, 103, 104, 107, 108, 110 |
| decision 🧑 | 101, 105, 106 |
| docs | 062, 109 |

## By priority

- **P0:** 001–007, 009, 011–013, 015–018, 021–024, 031, 032, 035–037, 039, 041, 043, 053, 054, 061, 062, 101, 105
- **P1:** 008, 010, 014, 033, 034, 038, 042, 044, 051, 052, 102–104, 106–109
- **P2:** 025, 026, 045, 046, 071, 110

# Board

As of: 2026-12-26 · ⚠ = open decision to settle beforehand · 🧑 = human

## Critical path

```
NS-081 (one colony) → 043 (light) → 083 (studio ants) → 082 (metamorphosis) → 041 (camera) → 044 (depth of field)
                                          └→ 084 (genes) → 039 (hero) ┘
085 (nest), 086 (food) → 088 (ancestors) → 052 (final image) → 053 (restart) → 054 (endurance) → 061 (submission)
```

## Waves (what can run at the same time)

1. NS-081 · 🧑 NS-107
2. NS-043, 085, 086 (three different modules, but all touch `station3/index.js`: merge one after another)
3. NS-083, 087, then NS-032 rework
4. NS-084, 082
5. NS-039, 041 · 🧑 NS-106
6. NS-044, 042
7. NS-088, 052, 053, then 054

If time runs short, drop in this order: 087 (keep haze and horizon), 088. **Never** 082, 083, 039.

## M8 Polish · 27.12. to 31.01.

Decided on 26.12.2026 after an audit of the finished version: no new features, only what is weak gets better. Work from top to bottom, one ticket at a time. Every look ticket needs the author's OK on before/after pictures. What is not accepted by 31.01. is dropped.

| Until | Block | Tickets |
|---|---|---|
| 03.01. | Safe and fast | 111–114 |
| 10.01. | Colony | 115, 116 · 🧑 117 |
| 17.01. | Ground and light | 118, 119 |
| 24.01. | Models | 120–122 |
| 31.01. | Small things, freeze | 123–125 |

If time runs short, drop in this order: 124, 123, 122, 120. **Never** 111, 112, 114, 125.

| ID | Title | Cat. | Prio | Size | Depends on |
|---|---|---|---|---|---|
| [NS-111](backlog/NS-111-baseline.md) | Safety commit and one measuring script | infra | P0 | S | – |
| [NS-112](backlog/NS-112-food-detail-levels.md) | Food in two levels of detail | render-s3 | P0 | M | 111 |
| [NS-113](backlog/NS-113-draw-only-what-counts.md) | Skip plants, litter and ground nobody sees | render-s3 | P1 | M | 112 |
| [NS-114](backlog/NS-114-steady-frame-rate.md) | The ancestor shot runs smoothly | look | P0 | M | 113 |
| [NS-115](backlog/NS-115-queues-at-doors-and-food.md) | Ants queue at doors and food | sim | P1 | M | 114 |
| [NS-116](backlog/NS-116-every-world-is-alive.md) | Every world looks alive | sim | P1 | M | 115 |
| [NS-117](backlog/NS-117-macro-photos.md) | 🧑 Own macro photos of the forest floor | research | P2 | S | – |
| [NS-118](backlog/NS-118-soil-close-up.md) | Soil that stays sharp next to an ant | look | P1 | M | 116, optional 117 |
| [NS-119](backlog/NS-119-portrait-light.md) | The portrait ant stands in good light | director | P1 | M | 118 |
| [NS-120](backlog/NS-120-job-colour.md) | Job colour that belongs to the body ⚠ | look | P1 | S | 119 |
| [NS-121](backlog/NS-121-ferns.md) | Ferns that look like ferns | render-s3 | P1 | M | 120 |
| [NS-122](backlog/NS-122-tree-trunks.md) | Tree trunks with bark | render-s3 | P2 | M | 121, optional 117 |
| [NS-123](backlog/NS-123-blur-without-dots.md) | Blur without a dot pattern | look | P2 | S | 122 |
| [NS-124](backlog/NS-124-live-number.md) | Subtitle shows how many ants live now ⚠ | director | P2 | S | 116 |
| [NS-125](backlog/NS-125-freeze-and-package.md) | Feature freeze, new video and new ZIP | infra | P0 | M | 111 to 124 (done or dropped) |

## M7 Submission · until 07.02.

Starts after the freeze (NS-125). What is left needs the author: second machine, proofreading, own words, submission. Own words and proofreading of the idea sections can start any time.

| ID | Title | Cat. | Prio | Size | Depends on |
|---|---|---|---|---|---|
| [NS-061](doing/NS-061-abgabe-zip.md) | Build submission ZIP and test on a foreign machine | infra | P0 | S | 054, 125 |
| [NS-062](doing/NS-062-readme-doku.md) | README and docs for the rule system | docs | P0 | M | 052 |
| [NS-109](doing/NS-109-vortrag.md) | 🧑 Prepare talk | docs | P1 | M | 062 |

## Done (62)

| ID | Title | Cat. | Prio | Size | Depends on |
|---|---|---|---|---|---|
| [NS-001](done/NS-001-vite-projekt.md) | Vite project and folder structure | infra | P0 | S | – |
| [NS-002](done/NS-002-seed-rng.md) | Seedable randomness | sim | P0 | S | 001 |
| [NS-003](done/NS-003-sim-geruest.md) | Sim scaffold: agent storage, params, createSim | sim | P0 | M | 002 |
| [NS-004](done/NS-004-pheromonfeld.md) | Pheromone field as grid | sim | P0 | M | 003 |
| [NS-005](done/NS-005-bewegung.md) | Movement: sensors, wobble, world edge | sim | P0 | M | 004 |
| [NS-006](done/NS-006-futter-nest-sammeln.md) | Nest, food and carrying states ⚠ | sim | P0 | M | 005 |
| [NS-007](done/NS-007-headless-runner.md) | Headless runner and determinism test | infra | P0 | S | 006 |
| [NS-008](done/NS-008-debug-viewer.md) | Debug viewer with controls | infra | P1 | S | 006 |
| [NS-009](done/NS-009-szenen-geruest.md) | Scene scaffold: three stations and fixed tick | infra | P0 | S | 003 |
| [NS-010](done/NS-010-aufnahme-skript.md) | Recording script in the project | infra | P1 | S | 001 |
| [NS-011](done/NS-011-energie-stoffwechsel.md) | Energy, metabolism and death ⚠ | sim | P0 | M | 006 |
| [NS-012](done/NS-012-tag-nacht.md) | Day-night cycle | sim | P0 | S | 011 |
| [NS-013](done/NS-013-fortpflanzung-mutation.md) | Feeding, reproduction, inheritance, mutation ⚠ | sim | P0 | M | 012 |
| [NS-014](done/NS-014-futter-nachwachsen.md) | Food regrows | sim | P1 | S | 006 |
| [NS-015](done/NS-015-statistik.md) | Statistics per day | sim | P0 | S | 013 |
| [NS-016](done/NS-016-balancing-sweep.md) | Balancing: parameter sweep and station presets | sim | P0 | M | 015 |
| [NS-017](done/NS-017-station1-renderer.md) | Station 1 (2022): circles only | render-s1 | P0 | M | 009, 016 |
| [NS-018](done/NS-018-diagramme.md) | Chart panels for station 1 | render-s1 | P0 | M | 015, 017 |
| [NS-021](done/NS-021-station2-feld.md) | Station 2 (2024): pheromone field and grid | render-s2 | P0 | M | 009, 016 |
| [NS-022](done/NS-022-station2-agenten.md) | Station 2: ants, nest, food | render-s2 | P0 | S | 021 |
| [NS-024](done/NS-024-singlefile-build-test.md) | Submission build, test early | infra | P0 | S | 022 |
| [NS-031](done/NS-031-terrain.md) | Terrain: height function and mesh | render-s3 | P0 | M | 009 |
| [NS-033](done/NS-033-streuung-steine-nadeln.md) | Scatter: stones, needles, plants | render-s3 | P1 | M | 031 |
| [NS-034](done/NS-034-hindernisse.md) | Obstacles in the sim | sim | P1 | S | 033 |
| [NS-035](done/NS-035-lowpoly-ameise.md) | Low-poly ant for the crowd | render-s3 | P0 | M | 009 |
| [NS-036](done/NS-036-laufanimation.md) | Walk animation: tripod gait in the vertex shader | render-s3 | P0 | M | 035, 108 |
| [NS-037](done/NS-037-ameisen-ausrichten-gene.md) | Ants on the terrain, genes visible | render-s3 | P0 | M | 031, 036 |
| [NS-038](done/NS-038-spuren-im-boden.md) | Pheromone trails in the ground | look | P1 | M | 032, 021 |
| [NS-081](done/NS-081-one-colony.md) | One colony for stations 2 and 3 | infra | P0 | S | 037 |
| [NS-043](done/NS-043-licht-schatten-tonemapping.md) | Light, shadow, tone mapping | look | P0 | M | 037 |
| [NS-085](done/NS-085-nest-mound.md) | Nest mound | render-s3 | P0 | M | 081 |
| [NS-086](done/NS-086-berries-and-seeds.md) | Food: berries and seeds | render-s3 | P0 | M | 081 |
| [NS-083](done/NS-083-studio-ant-lod.md) | Every ant is the studio ant: three levels of detail | render-s3 | P0 | L | 036, 037 |
| [NS-084](done/NS-084-genes-in-the-body.md) | Genes visible in the body | render-s3 | P1 | M | 083 |
| [NS-087](done/NS-087-macro-world.md) | Macro world: leaves, moss, horizon | render-s3 | P1 | M | 081, 043 |
| [NS-032](done/NS-032-boden-material.md) | Ground material: soil | look | P0 | M | 031, 107 |
| [NS-082](done/NS-082-metamorphosis.md) | Metamorphosis: station 2 becomes station 3 | director | P0 | L | 081, 083, 043 |
| [NS-041](done/NS-041-kamera-director.md) | Camera director: ride with hold points | director | P0 | M | 081 |
| [NS-042](done/NS-042-untertitel-blenden.md) | Subtitles and fades | director | P1 | S | 041 |
| [NS-053](done/NS-053-neustart-seed.md) | Restart with new seed and warm-up | director | P0 | S | 042 |
| [NS-089](done/NS-089-ant-contrast.md) | Ants stand out against food | look | P1 | S | 086, 087 |
| [NS-039](done/NS-039-hero-ameise.md) | Hero ant: the studio model in the living colony | render-s3 | P0 | M | 083, 084 |
| [NS-044](done/NS-044-postprocessing-tiefenschaerfe.md) | Postprocessing and depth of field | look | P0 | M | 041, 043 |
| [NS-088](done/NS-088-ancestor-and-descendant.md) | Finale: ancestor and descendant | director | P1 | M | 039, 084, 085 |
| [NS-052](done/NS-052-vergleichsbild.md) | Final image: one colony, two worlds ⚠ | director | P1 | M | 082, 041, 106 |
| [NS-054](done/NS-054-dauertest.md) | Endurance test, 30 minutes | infra | P0 | S | 053, 052 |
| [NS-092](done/NS-092-visible-night.md) | Night is visible on the soil | look | P1 | S | – |
| [NS-023](done/NS-023-performance-gate.md) | Performance measurement and gate decision | infra | P0 | M | 022 |
| [NS-090](done/NS-090-varied-worlds.md) | Every run gets its own world | sim | P1 | M | – |
| [NS-091](done/NS-091-readable-ancestor.md) | Ancestor and descendant differ at a glance | look | P1 | S | 090 |
| [NS-093](done/NS-093-nest-entrances.md) | Ants use the nest entrances | sim | P1 | M | – |
| [NS-094](done/NS-094-feet-on-needles.md) | Ants walk on the needles, not through them | render-s3 | P1 | S | 093 |
| [NS-095](done/NS-095-bending-body.md) | The body bends in curves | render-s3 | P1 | M | – |
| [NS-096](done/NS-096-soft-suspension.md) | The body rides softly over bumps | render-s3 | P2 | M | 095 |
| [NS-097](done/NS-097-ants-avoid-ants.md) | Ants make way for each other | sim | P1 | M | 093 |
| [NS-098](done/NS-098-more-plants.md) | More plants on the forest floor | render-s3 | P1 | M | – |
| [NS-099](done/NS-099-grown-leaf-veins.md) | Leaf veins that grow by rules | render-s3 | P2 | M | – |
| [NS-100](done/NS-100-size-has-a-benefit.md) | Being large pays off: load depends on size | sim | P1 | M | 093, 097 |
| [NS-101](done/NS-101-neutral-gene.md) | A gene that does nothing: selection or chance? | sim | P1 | S | 100 |
| [NS-106](done/NS-106-entscheidung-vergleichsbild.md) | 🧑 Decision: what does the comparison image look like? | decision | P1 | S | – |
| [NS-107](done/NS-107-moodboard-fotos.md) | 🧑 Moodboard station 3 and own macro photos | research | P1 | M | – |
| [NS-110](done/NS-110-biology-research.md) | 🧑 Research and decision: how far should the biology go? | research | P1 | M | – |

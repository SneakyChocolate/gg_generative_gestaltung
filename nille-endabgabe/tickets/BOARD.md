# Board

Stand: 2026-12-20 · Status: alles in `backlog/` · ⚠ = offene Entscheidung vorher klären · 🧑 = Mensch

## Kritischer Pfad

```
NS-001 → 002 → 003 → 004 → 005 → 006 → 011 → 012 → 013 → 015 → 016 → 021 → 022 → 023 (Gate)
      → 031 → 035 → 036 → 037 → 039 → 041 → 044 → 053 → 054 → 061 (Abgabe)
```

Alles auf dem Pfad, das sich verzögert, verschiebt die Abgabe. Alles daneben hat Puffer.

## Zwei Spuren

- **Sim-Spur** (`src/sim/`): NS-002 bis 016, 034, 051. Nacheinander abarbeiten, nicht parallel: Die Tickets teilen sich `sim.js` und `params.js`.
- **Render-Spur** (`src/render/`, `src/look/`, `src/director/`): Kann parallel zur Sim-Spur laufen, sobald NS-009 steht. NS-031 (Terrain) und NS-035 (Low-Poly-Ameise) hängen nur an NS-009 und können vorgezogen werden.

---

## M1 Fundament · 21.12.–27.12.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-001](backlog/NS-001-vite-projekt.md) | Vite-Projekt und Ordnerstruktur | infra | P0 | S | agent | – |
| [NS-002](backlog/NS-002-seed-rng.md) | Seedbarer Zufall | sim | P0 | S | agent | 001 |
| [NS-003](backlog/NS-003-sim-geruest.md) | Sim-Gerüst: Agenten-Speicher, Params | sim | P0 | M | agent | 002 |
| [NS-004](backlog/NS-004-pheromonfeld.md) | Pheromonfeld als Grid | sim | P0 | M | agent | 003 |
| [NS-005](backlog/NS-005-bewegung.md) | Bewegung: Sensoren, Torkeln, Rand | sim | P0 | M | agent | 004 |
| [NS-006](backlog/NS-006-futter-nest-sammeln.md) | Nest, Futter, Sammel-Zustände ⚠ | sim | P0 | M | agent | 005, 105 |
| [NS-007](backlog/NS-007-headless-runner.md) | Headless-Runner, Determinismus | infra | P0 | S | agent | 006 |
| [NS-008](backlog/NS-008-debug-viewer.md) | Debug-Viewer mit Reglern | infra | P1 | S | agent | 006 |
| [NS-009](backlog/NS-009-szenen-geruest.md) | Szenen-Gerüst, fester Takt | infra | P0 | S | agent | 003 |
| [NS-010](backlog/NS-010-aufnahme-skript.md) | Aufnahme-Skript | infra | P1 | S | agent | 001 |
| [NS-101](backlog/NS-101-mail-dozent.md) | 🧑 Mail Dozent: Stack + Flucht/Jagd | entscheidung | P0 | S | mensch | – |
| [NS-102](backlog/NS-102-paper-deneubourg.md) | 🧑 Paper Deneubourg 1990 | recherche | P1 | S | mensch | – |
| [NS-103](backlog/NS-103-paper-reynolds-lague.md) | 🧑 Reynolds 1999 + Lague | recherche | P1 | S | mensch | – |
| [NS-104](backlog/NS-104-paper-jones-physarum.md) | 🧑 Paper Jones 2010 | recherche | P1 | S | mensch | – |
| [NS-105](backlog/NS-105-entscheidung-regelsystem.md) | 🧑 Regelsystem festlegen | entscheidung | P0 | S | mensch | 102, 103 |

**Wellen (was gleichzeitig geht):**

1. NS-001 · 🧑 NS-101, 102, 103, 104
2. NS-002, NS-010
3. NS-003
4. NS-004, NS-009 · 🧑 NS-105
5. NS-005
6. NS-006
7. NS-007, NS-008

**Ende M1:** Sim läuft im Terminal und im Debug-Viewer, Straßen entstehen. Video `videos/m1.mp4`.

## M2 Regelsystem + Station 1 · 28.12.–03.01.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-011](backlog/NS-011-energie-stoffwechsel.md) | Energie, Stoffwechsel, Tod ⚠ | sim | P0 | M | agent | 006, 105 |
| [NS-012](backlog/NS-012-tag-nacht.md) | Tag-Nacht-Zyklus | sim | P0 | S | agent | 011 |
| [NS-013](backlog/NS-013-fortpflanzung-mutation.md) | Fütterung, Fortpflanzung, Mutation ⚠ | sim | P0 | M | agent | 012, 105 |
| [NS-014](backlog/NS-014-futter-nachwachsen.md) | Futter wächst nach | sim | P1 | S | agent | 006 |
| [NS-015](backlog/NS-015-statistik.md) | Statistik pro Tag | sim | P0 | S | agent | 013 |
| [NS-016](backlog/NS-016-balancing-sweep.md) | Balancing: Sweep + Presets | sim | P0 | M | agent | 015 |
| [NS-017](backlog/NS-017-station1-renderer.md) | Station 1: nur Kreise | render-s1 | P0 | M | agent | 009, 016 |
| [NS-018](backlog/NS-018-diagramme.md) | Diagramm-Panels | render-s1 | P0 | M | agent | 015, 017 |

**Parallel möglich:** NS-031 und NS-035 aus M4 vorziehen (Render-Spur).
**Ende M2:** Selektion in den Diagrammen sichtbar, Station 1 fertig. Video `videos/m2.mp4`.

## M3 Station 2 + Performance-Gate · 04.01.–10.01.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-021](backlog/NS-021-station2-feld.md) | Station 2: Feld und Raster | render-s2 | P0 | M | agent | 009, 016 |
| [NS-022](backlog/NS-022-station2-agenten.md) | Station 2: Agenten, Nest, Futter | render-s2 | P0 | S | agent | 021 |
| [NS-023](backlog/NS-023-performance-gate.md) | Performance-Messung + Gate | infra | P0 | M | agent + 🧑 | 022 |
| [NS-024](backlog/NS-024-singlefile-build-test.md) | Abgabe-Build früh testen | infra | P0 | S | agent | 022 |
| [NS-025](backlog/NS-025-sim-worker.md) | Sims im Web Worker (nur nach Gate) | infra | P2 | M | agent | 023 |
| [NS-026](backlog/NS-026-zig-wasm.md) | Zig/WASM (nur nach Gate) | sim | P2 | L | agent | 023 |
| [NS-107](backlog/NS-107-moodboard-fotos.md) | 🧑 Moodboard + Makrofotos | recherche | P1 | M | mensch | – |
| [NS-108](backlog/NS-108-recherche-insektengang.md) | 🧑 Wie laufen Ameisen? | recherche | P1 | S | mensch | – |
| [NS-110](backlog/NS-110-paper-terrain-poisson.md) | 🧑 Quilez + Bridson | recherche | P2 | S | mensch | – |

**Ende M3:** Gate entschieden, Build läuft per `file://`. Video `videos/m3.mp4`.

## M4 Station 3 Rohbau · 11.01.–17.01.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-031](backlog/NS-031-terrain.md) | Terrain: Höhe und Mesh | render-s3 | P0 | M | agent | 009 |
| [NS-032](backlog/NS-032-boden-material.md) | Boden-Material Erde | look | P0 | M | agent | 031, 107 |
| [NS-033](backlog/NS-033-streuung-steine-nadeln.md) | Steine, Nadeln, Pflanzen | render-s3 | P1 | M | agent | 031 |
| [NS-034](backlog/NS-034-hindernisse.md) | Hindernisse in der Sim | sim | P1 | S | agent | 033 |
| [NS-035](backlog/NS-035-lowpoly-ameise.md) | Low-Poly-Ameise | render-s3 | P0 | M | agent | 009 |
| [NS-036](backlog/NS-036-laufanimation.md) | Laufanimation Dreifußgang | render-s3 | P0 | M | agent | 035, 108 |
| [NS-037](backlog/NS-037-ameisen-ausrichten-gene.md) | Ausrichtung + Gene sichtbar | render-s3 | P0 | M | agent | 031, 036 |
| [NS-038](backlog/NS-038-spuren-im-boden.md) | Pheromonspuren im Boden | look | P1 | M | agent | 032, 021 |
| [NS-039](backlog/NS-039-hero-ameise.md) | Hero-Ameise | render-s3 | P0 | M | agent | 037 |

**Ende M4:** Ganzer Ablauf in 3D, Look roh. Video `videos/m4.mp4`.

## M5 Look + Dramaturgie · 18.01.–24.01.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-041](backlog/NS-041-kamera-director.md) | Kamera-Director | director | P0 | M | agent | 009 |
| [NS-042](backlog/NS-042-untertitel-blenden.md) | Untertitel und Blenden | director | P1 | S | agent | 041 |
| [NS-043](backlog/NS-043-licht-schatten-tonemapping.md) | Licht, Schatten, Tone Mapping | look | P0 | M | agent | 037 |
| [NS-044](backlog/NS-044-postprocessing-tiefenschaerfe.md) | Postprocessing + Tiefenunschärfe | look | P1 | M | agent | 041, 039 |
| [NS-045](backlog/NS-045-bloom.md) | Bloom, dezent | look | P2 | S | agent | 044 |
| [NS-046](backlog/NS-046-hierarchie-masse.md) | Masse zurücknehmen | look | P2 | S | agent | 044 |
| [NS-106](backlog/NS-106-entscheidung-vergleichsbild.md) | 🧑 Vergleichsbild entscheiden | entscheidung | P1 | S | mensch | 051 |

**Ende M5:** Video, das man Fremden zeigen kann. `videos/m5.mp4`.

## M6 Abschluss + Feature Freeze · 25.01.–31.01.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-051](backlog/NS-051-besuchskarte.md) | Besuchskarte | sim | P1 | S | agent | 016 |
| [NS-052](backlog/NS-052-vergleichsbild.md) | Vergleichsbild ⚠ | director | P1 | M | agent | 051, 106 |
| [NS-053](backlog/NS-053-neustart-seed.md) | Neustart, neuer Seed, Vorlauf | director | P0 | S | agent | 042 |
| [NS-054](backlog/NS-054-dauertest.md) | Dauertest 30 min | infra | P0 | S | agent | 053 |

**31.01.: Feature Freeze.** Danach nur noch Bugs.

## M7 Abgabe · 01.02.–07.02.

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-061](backlog/NS-061-abgabe-zip.md) | ZIP bauen + fremd testen | infra | P0 | S | agent + 🧑 | 054 |
| [NS-062](backlog/NS-062-readme-doku.md) | README + Regelsystem-Doku | doku | P0 | M | agent + 🧑 | 052 |
| [NS-109](backlog/NS-109-vortrag.md) | 🧑 Vortrag | doku | P1 | M | mensch | 062 |

## Optional

| ID | Titel | Kat. | Prio | Größe | Wer | Abhängig von |
|---|---|---|---|---|---|---|
| [NS-071](backlog/NS-071-spinne-raeuber.md) | Spinne als Räuber | sim + render-s3 | P2 (P1 nach NS-101) | L | agent | 101, 037 |

---

## Nach Kategorie

| Kategorie | Tickets |
|---|---|
| sim | 002, 003, 004, 005, 006, 011, 012, 013, 014, 015, 016, 026, 034, 051 |
| infra | 001, 007, 008, 009, 010, 023, 024, 025, 054, 061 |
| render-s1 | 017, 018 |
| render-s2 | 021, 022 |
| render-s3 | 031, 033, 035, 036, 037, 039 |
| look | 032, 038, 043, 044, 045, 046 |
| director | 041, 042, 052, 053 |
| recherche 🧑 | 102, 103, 104, 107, 108, 110 |
| entscheidung 🧑 | 101, 105, 106 |
| doku | 062, 109 |

## Nach Priorität

- **P0:** 001–007, 009, 011–013, 015–018, 021–024, 031, 032, 035–037, 039, 041, 043, 053, 054, 061, 062, 101, 105
- **P1:** 008, 010, 014, 033, 034, 038, 042, 044, 051, 052, 102–104, 106–109
- **P2:** 025, 026, 045, 046, 071, 110

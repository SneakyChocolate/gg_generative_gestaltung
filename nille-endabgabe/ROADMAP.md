# Roadmap Endabgabe: „Natural Selection – vier Jahre in einer Szene“

Stand: 2026-12-20 · Abgabe: **08.02.2027, 10:00** · ZIP max. 100 MB
Konzept: [ressources/konzept.md](ressources/konzept.md) · Aufgabe: [ressources/task.md](ressources/task.md) · Skizze: [demo.html](demo.html) / [demo.mp4](demo.mp4)

---

## 1. Vision

Eine einzige 3D-Szene, in der dieselben Regeln der natürlichen Selektion in drei Entwicklungsstufen meines eigenen Projekts laufen: 2022 als flache Kreise, 2024 als dichtes 2D-System mit Pheromonstraßen, heute als Ameisen auf echter Erde. Die Kamera erzählt die Geschichte, die Simulation schreibt jedes Mal ein anderes Ende.

**Leitsatz:** Dieselben Regeln, mehr Welt.

## 2. Ziele und Erfolgskriterien

| Ziel | Woran ich es messe |
|---|---|
| Läuft stabil (Bewertung: funktionsfähig) | 30 min Dauerlauf ohne Absturz, ≥ 50 fps auf dem Präsentations-Laptop |
| Schwarmverhalten mit autonomen Agenten (Bewertung) | Straßen entstehen sichtbar von selbst, ohne Skript |
| Eigene gestalterische Idee (Bewertung) | Die drei Stationen sind auf einen Blick unterscheidbar und erzählen eine Entwicklung |
| Technische oder gestalterische Exzellenz (Bewertung) | Station 3 hält einer Nahaufnahme stand. Vorher/nachher-Vergleich überzeugt Leute, die das Projekt nicht kennen |
| Generativ, nie gleich (Aufgabe) | Zwei Durchläufe nebeneinander: andere Population, andere Straßen, anderes Endbild |
| Regelsystem nachvollziehbar (Aufgabe) | Ich kann es im Vortrag in 60 s mit einer Folie erklären |
| Flucht/Jagd (Bewertung, 1 von 5 Punkten) | **Offen.** Beim Dozenten klären, siehe Risiken |

## 3. Leitprinzipien

1. **Look vor Features.** Lieber zwei Effekte, die sitzen, als sechs, die sich streiten. Jedes Feature muss sich im Bild rechtfertigen.
2. **Ein Regelsystem, drei Darstellungen.** Die Simulation kennt keine Stationen. Stationen sind nur Renderer und Parameter-Sets.
3. **Vertical Slice zuerst, dann Tiefe.** Es gibt immer eine durchlaufende Version von Anfang bis Ende (die Skizze ist schon eine). Danach wird sie Station für Station besser, statt eine Station perfekt zu machen und die anderen fehlen.
4. **Recherche vor Implementierung.** Für jedes nicht-triviale Modul erst eine Quelle (Paper, Talk, Referenzbild), dann Code. Siehe Abschnitt 7.
5. **Kein One-Shot.** Kleine Tickets, jedes mit einem sichtbaren Ergebnis. Ich entscheide, Claude baut, ich reviewe.
6. **Jeder Meilenstein endet mit einem Video.** Gleiche Aufnahme-Pipeline wie für `demo.mp4`. So sehe ich den Fortschritt, und am Ende habe ich Material für den Vortrag („so sah es in Woche 2 aus“).

## 4. Architektur: wie modular

```
src/
  sim/          Regelsystem, kein Three.js, kein DOM, mit Seed
    rng.js        seedbarer Zufall: gleicher Seed = gleicher Lauf (zum Debuggen)
    agents.js     Struktur-of-Arrays: Position, Energie, Gene
    field.js      Pheromonfeld als Grid (Float32Array), Verdunstung, Diffusion, Verstärkung
    movement.js   Sensoren, Torkeln, Hindernisse
    food.js       Nest, Futter, Sammel-Zustände
    life.js       Stoffwechsel, Tag/Nacht, Fortpflanzung, Mutation
    stats.js      Population, Geburten/Tote, Ø-Gene pro Tag
  render/       station1.js, charts.js, station2.js, station3/
  look/         lights.js, post.js
  director/     camera.js (Keyframes, Spline, Haltezeiten), overlay.js (Untertitel, Blenden)
  main.js       baut die Szene, verbindet Sim-Instanzen mit Renderern
tools/          run.mjs, sweep.mjs, record.mjs, soak.mjs
```

Verbindlicher Vertrag (Einheiten, Koordinaten, Sim-API): [tickets/CONTEXT.md](tickets/CONTEXT.md).

- Jede Station hat **ihre eigene Sim-Instanz** mit eigenem Parameter-Set (50 / 500 / n Agenten, mit oder ohne Pheromon-Verstärkung). Gleicher Code, andere Konstanten.
- Die Sim ist headless und deshalb schnell testbar: im Node-Script 10.000 Ticks laufen lassen und die Populationskurve prüfen, ohne Browser.
- Die WASM-Frage wird erst gestellt, wenn messbar etwas zu langsam ist. Durch die Trennung lässt sich `sim/` später austauschen, ohne die Renderer anzufassen.
- **Performance-Gate (NS-023, 21.12.2026), Empfehlung, Entscheidung durch Mensch offen:** reines JS reicht, NS-025 (Worker) und NS-026 (WASM) bleiben P2. Bei Zielgröße (s2+s3 je ~1270 Ameisen) kosten alle drei Sims zusammen 4,2 ms pro Sim-Tick, die Frames halten trotzdem 7,7 ms Median / 8,7 ms p95 auf dem M1 Max. Mit `PARAMS.s1.fieldN` klein (s1 nutzt das Pheromonfeld nicht) sinkt der Tick auf ~3,4 ms. Worker erst ab ~2000 Ameisen pro Station, Feld bei 256² lassen. Zahlen im Ticket.

## 5. Zeitplan und Meilensteine

7 Wochen. Letzte Woche ist Puffer und Abgabe, nicht Entwicklung.

| Woche | Zeitraum | Meilenstein | Inhalt | Ende der Woche |
|---|---|---|---|---|
| 0 | erledigt | **M0 Skizze** | Grobe Demo mit drei Stationen und Kamerafahrt | ✅ `demo.mp4` |
| 1 | 21.12.–27.12. | **M1 Fundament** | Ordnerstruktur, seedbarer RNG, Sim-Kern headless, Pheromonfeld als Grid. Recherche Runde 1 (Ameisen-Pheromone, Steering) | Sim läuft in Node, Kurve plausibel |
| 2 | 28.12.–03.01. | **M2 Regelsystem + Station 1** | Hunger, Tag/Nacht, Fortpflanzung, Mutation. Balancing. Station 1 final im Look, Diagramme aus echten Stats | Station 1 fertig, Selektion sichtbar in den Diagrammen |
| 3 | 04.01.–10.01. | **M3 Station 2 + Performance-Gate** | 500+ Agenten, drei Pheromone, Straßen, Job-Farben, Chunk-Raster. Messen: wie viele Agenten bei 60 fps? | **Gate:** reicht JS oder brauchen wir WASM? |
| 4 | 11.01.–17.01. | **M4 Station 3 Rohbau** | Terrain mit Erde, Pflanzen, Steine. InstancedMesh-Ameisen mit Laufanimation. Hero-Ameise. Spuren als Textur auf dem Boden | Ganzer Ablauf in 3D, Look noch roh |
| 5 | 18.01.–24.01. | **M5 Look + Dramaturgie** | Licht, Schatten, Tiefenunschärfe, leichtes Bloom (nur Station 3). Kamerafahrt fein, Untertitel, Übergänge | Video, das man Fremden zeigen kann |
| 6 | 25.01.–31.01. | **M6 Abschluss + Feature Freeze** | Vergleichsbild am Ende, Seed-Neustart, 30-min-Dauertest. **Ab 31.01. keine neuen Features** | Release Candidate |
| 7 | 01.02.–07.02. | **M7 Abgabe** | Bugfixes, ZIP-Build testen (ohne Server, auf fremdem Rechner), README/Dokumentation, Vortrag | ZIP liegt bereit am 07.02. |

**Warum diese Reihenfolge:** Regelsystem zuerst, weil alle drei Stationen davon abhängen. Station 2 vor 3, weil dort das Performance-Gate liegt, und die Antwort bestimmt, wie Station 3 gebaut wird. Look kommt spät, aber nicht zuletzt, damit noch eine Woche für Feinschliff bleibt.

## 6. Was wir brauchen

**Technik (entschieden 2026-12-20)**
- **Alles im Browser, kein Backend.** Ein Rust/Zig-Server würde die ZIP-Abgabe riskant machen (Binary muss beim Dozenten laufen) und nicht den eigentlichen Engpass lösen, das Rendern.
- **Three.js 0.160.0** über npm, gleiche Version wie ha5 und ant-studio.
- **Sim in reinem JS** mit Typed Arrays. Das Pheromonfeld bleibt auf der CPU, weil die Agenten es jeden Tick lesen. Auf die GPU geht es nur zur Darstellung.
- **Zig/WASM bzw. Web Worker nur nach dem Performance-Gate** (NS-023), Zig-Setup aus ha5 wiederverwenden.
- **Vite** + `vite-plugin-singlefile`: Abgabe als eine HTML-Datei, läuft per `file://`. Früh getestet in NS-024.
- **Präsentationsrechner:** MacBook Pro 16" 2021, M1 Max (32 GPU-Kerne), 32 GB, 3456×2234 @ 120 Hz. `pixelRatio` max. 1.5, fester Sim-Takt 30 Hz.
- Aufnahme-Pipeline (Playwright + System-Chrome + ffmpeg) → `tools/record.mjs` (NS-010)
- Performance-Overlay aus `ha5/perf.js` (NS-023)

**Gestaltung**
- Moodboard pro Station: Station 1/2 = Original-Screenshots aus dem Repo, Station 3 = Makrofotografie Ameisen und Waldboden, Dokumentarfilm-Stills (z. B. BBC-Naturdokus) für Licht und Tiefenschärfe
- Farbpalette pro Station festlegen und in einer Datei halten
- Typografie für Untertitel (eine Schrift, zurückhaltend)

**Eigenes Ausgangsmaterial** (die Aufgabe fragt danach)
- Code und Screenshots aus dem Original-Repo
- Idee: eigene Makrofotos von Erde, Steinen, Ameisen als Textur-Grundlage für Station 3. Das wäre echtes „eigenes Material“ statt nur prozedural.

**Organisation**
- Ticket-System: [tickets/](tickets/README.md), Übersicht in [tickets/BOARD.md](tickets/BOARD.md)
- Wöchentlicher Check-in: Video ansehen, Roadmap anpassen, nächste Tickets wählen

## 7. Recherche: Paper und Quellen

Ablauf: Ich lade das Paper herunter und lese es, schreibe eine Kurz-Notiz nach `ressources/papers/<name>.md` (Kernidee, Formeln, was wir davon nehmen) und gebe Claude Notiz + PDF. Daraus wird ein Ticket. So bleibt nachvollziehbar, woher jede Regel kommt. Das ist auch gutes Vortragsmaterial.

Kandidaten, nach Meilenstein sortiert (Auswahl ist ein Vorschlag, bitte prüfen):

| Für | Quelle | Wozu |
|---|---|---|
| M1 | Deneubourg et al. 1990, *The self-organizing exploratory pattern of the Argentine ant* | Klassiker: wie aus Pheromon-Verstärkung Straßen entstehen |
| M1 | Reynolds 1999, *Steering Behaviors for Autonomous Characters* | Wander, Seek, Arrive: saubere Bewegung statt Zittern |
| M1 | Jones 2010, *Characteristics of pattern formation and evolution in approximations of Physarum transport networks* | Agent + Sensor + Spurfeld auf Grid: sehr ähnliches Modell, gut für Performance und Optik der Straßen |
| M2 | Dorigo & Stützle, *Ant Colony Optimization* (Kap. 1–2) | Verdunstung und Verstärkung formal sauber |
| M2 | Grundlagen genetische Algorithmen / Mutation (z. B. Karl Sims 1994, *Evolving Virtual Creatures*) | Inspiration, wie Gene sichtbar werden |
| M4 | Inigo Quilez, Artikel zu Noise und Terrain (iquilezles.org) | Erdboden mit Relief, Normalen |
| M4 | Bridson 2007, *Fast Poisson Disk Sampling* | Pflanzen und Steine natürlich verteilen |
| M4 | Prozedurale Laufanimation (IK, Tripod-Gang bei Insekten) | Ameisen sollen laufen, nicht gleiten |
| M5 | Three.js-Postprocessing-Beispiele (Bokeh, UnrealBloom) | Tiefenunschärfe und Bloom |

## 8. Risiken

| Risiko | Folge | Gegenmaßnahme |
|---|---|---|
| Aufgabe sagt „p5.js (Version 2)“, Dozent sagte mündlich: egal | Punktabzug | **Schriftlich bestätigen lassen** (kurze Mail) |
| Bewertungspunkt Flucht/Jagd | −1 von 5 Punkten | Beim Dozenten nachfragen. Plan B: Spinne in Station 3 als kleiner Räuber, frühestens M5, vorher Ticket im Backlog |
| Performance in Station 3 | Ruckeln im Vortrag | Gate in M3, InstancedMesh, LOD, notfalls weniger Agenten |
| Feature Creep | Look leidet | Feature Freeze 31.01., Leitprinzip 1 |
| ZIP läuft nicht auf fremdem Rechner | Note 0 für „funktionsfähig“ | Build-Entscheidung bis M3, Test auf zweitem Rechner in M7 |
| Weihnachten/Silvester | weniger Zeit in Woche 1–2 | Puffer in Woche 7, siehe offene Fragen |

## 9. Ticket-System

Aufgesetzt in [tickets/](tickets/README.md): 56 Tickets (46 für Agents, 10 für dich), Status = Ordner (`backlog/`, `doing/`, `done/`).

- [tickets/BOARD.md](tickets/BOARD.md): Übersicht nach Meilenstein, Kategorie, Priorität, mit kritischem Pfad und Wellen für parallele Subagents
- [tickets/CONTEXT.md](tickets/CONTEXT.md): gemeinsamer Kontext für jeden Agenten (Stack, Koordinaten, Sim-API, wiederverwendbarer Code aus ha5 und ant-studio, Code-Regeln)
- [tickets/README.md](tickets/README.md): Felder, Nummern, Ablauf mit Subagent

## 10. Offene Fragen an mich

- [ ] Welche Tage bin ich über Weihnachten/Silvester raus?
- [ ] Wie viele Stunden pro Woche realistisch?
- [x] Präsentations-Laptop: MacBook Pro M1 Max (siehe Abschnitt 6)
- [ ] Station 1 und 2: Originallogik nachbauen oder nur stilistisch zitieren? (aus dem Konzept offen)
- [ ] Bachelorarbeit als eigene Station oder nur im Vortrag?
- [ ] Eigene Makrofotos für Station 3 machen?
- [ ] Gibt es einen Vortrag/eine Präsentation zur Abgabe, und wann?

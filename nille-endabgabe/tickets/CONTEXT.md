# Agent-Kontext (Pflichtlektüre vor jedem Ticket)

Dieses Dokument + das Ticket = alles, was ein Agent zum Umsetzen braucht. Bei Widerspruch gilt das Ticket.

## Projekt in drei Sätzen

Endabgabe „Natural Selection – vier Jahre in einer Szene“ (Generative Gestaltung, Abgabe 08.02.2027). Eine Three.js-Szene mit drei Stationen, die dasselbe Regelsystem (Ameisen, Pheromone, Gene, natürliche Selektion) in drei Entwicklungsstufen zeigen: 2022 flache Kreise, 2024 dichtes 2D mit Pheromonstraßen, heute 3D-Ameisen auf Erde. Eine feste Kamerafahrt führt durch alle drei, keine Interaktion.

Hintergrund bei Bedarf: [../ressources/konzept.md](../ressources/konzept.md) · Plan: [../ROADMAP.md](../ROADMAP.md) · Skizze: [../demo.html](../demo.html)

## Tech-Stack (entschieden)

- **Three.js 0.160.0** (gleiche Version wie ha5 und ant-studio), über npm, nicht CDN.
- **Vite** als Dev-Server und Build. Abgabe = eine Datei über `vite-plugin-singlefile`, muss per `file://` laufen.
- **Simulation in reinem JS** mit Typed Arrays. Kein Backend. Zig/WASM nur nach Performance-Gate (NS-023).
- **Tests:** `node --test` (eingebaut), keine Test-Frameworks.
- Keine weiteren Abhängigkeiten ohne Rückfrage. `lil-gui` kommt aus `three/addons/libs/lil-gui.module.min.js`.

## Ordnerstruktur

```
nille-endabgabe/
  index.html            Einstieg (Vite)
  src/
    main.js             Szene, Stationen, Loop
    sim/                Regelsystem. KEIN three, KEIN DOM, KEIN Math.random
      rng.js  params.js  sim.js  agents.js  field.js  movement.js  food.js  life.js  stats.js
      *.test.js
    render/             station1.js  station2.js  station3/…  charts.js
    director/           camera.js  overlay.js
    look/               lights.js  post.js
  tools/                record.mjs  sweep.mjs  soak.mjs
  tickets/              dieses System
```

## Koordinaten und Einheiten (für alle verbindlich)

- **Sim-Welt:** Quadrat, Kantenlänge `W = 4000` Sim-Einheiten, Ursprung in der Mitte, `x, y ∈ [-2000, 2000]`. Die Größen stammen aus dem Original (Nest-Radius 300, Sicht 300–500, Chunk 1000).
- **Heading:** Radiant, `0` = +x, wächst Richtung +y. Bewegung: `x += cos(h)·v·dt`, `y += sin(h)·v·dt`.
- **Takt:** fester Sim-Schritt `SIM_HZ = 30`, `dt = 1/30`. Rendern mit Display-Rate (120 Hz auf dem Präsentations-Laptop). Akkumulator-Loop, maximal 4 Sim-Schritte pro Frame.
- **Three-Szene:** y nach oben. Station s liegt bei `(X_s, 0, 0)` mit `X_1 = -40, X_2 = 0, X_3 = 40`, Fläche 30×30.
- **Umrechnung Sim → Three:** `S = 30 / 4000`. `three.x = X_s + x·S`, `three.z = y·S`. Yaw eines Modells mit Vorwärtsachse +x: `rotation.y = -h`.
- **Modelle:** Vorwärtsachse +x, oben +y. Abweichende Modelle bekommen einen festen Offset.

## Sim-API (Vertrag zwischen sim/ und render/)

```js
const sim = createSim(params, seed);
sim.step();              // ein Tick, dt = 1/SIM_HZ
sim.stepMany(n);
sim.reset(seed);
sim.agents;              // Struktur-of-Arrays, Länge = capacity, gültig sind [0, count)
                         // count, id, x, y, heading, energy, age, odometer, tSinceSource,
                         // gSpeed, gSight, gDrunk, gSize, job, carrying
sim.field;               // { n, data: Float32Array(n*n*3) }, Kanäle 0 blau (suchen), 1 weiß (heimkehren), 2 grün (Futter)
sim.food;                // [{ x, y, amount }]
sim.nest;                // { x, y, radius, stock, capacity }
sim.clock;               // { tick, day, dayProgress, isNight }
sim.stats;               // Arrays pro Tag, siehe NS-015
```

- Jobs: `0 = Porter (royalblue)`, `1 = Vision Scout (green)`, `2 = Speed Scout (palegreen)`.
- Entfernen eines Agenten: Swap mit dem letzten gültigen Index. Renderer dürfen sich deshalb **nicht** auf Indizes verlassen, sondern auf `id` oder auf Werte wie `odometer`.
- Parameter pro Station in `src/sim/params.js`: `PARAMS.s1`, `PARAMS.s2`, `PARAMS.s3`. Gleicher Code, andere Konstanten.

## Wiederverwendbarer Code im Repo

Kopieren statt importieren: Die Abgabe-ZIP muss für sich allein laufen. Quelle im Kommentar am Dateikopf nennen.

| Was | Wo |
|---|---|
| `mulberry32`, `noise2`, `fbm3`, `erodedFbm`, `ridged`, `poissonDisk`, `smoothMin`, `smoothstep` | `../../ha5/noise.js` |
| Felsen (fbm-verformtes Icosaeder) | `../../ha5/rocks.js` |
| Terrain-Mesh aus `heightAt` | `../../ha5/terrain.js` |
| Kamera-Checkpoints, Catmull-Rom + Slerp, localStorage | `../../ha5/camera-path.js`, `../../ha5/camera-path.json` |
| Verfolger-Kamera | `../../ha5/follow-cam.js` |
| Performance-Overlay (GPU-Timer, Benchmark `?bench=`) | `../../ha5/perf.js` |
| Debug-Panel | `../../ha5/debug.js` |
| Zig→WASM-Sim + Loader | `../../ha5/zig/`, `../../ha5/wasm.js`, `../../ha5/zig-implementation.md` |
| Detailliertes Ameisenmodell `createAnt(form, presetName)`, `PRESETS` | `../ant-studio/ant-v2.js`, `../ant-studio/ant.js` |
| Postprocessing-Kette (AgX, Bokeh, Bloom, OutputPass) | `../ant-studio/index.html` ab Zeile 138 |
| Aufnahme Playwright + ffmpeg | NS-010 |

## Code-Regeln

- **Keine Inline-Kommentare.** Selbsterklärende Namen. Ausnahme: Quellenangabe (Paper, Formel) am Dateikopf oder über einer Funktion.
- Kleinste Lösung, die das Ticket erfüllt. Keine Abstraktion auf Vorrat, keine Konfiguration, die nicht verlangt ist.
- `sim/` ist deterministisch: gleicher Seed + gleiche Params = identischer Zustand. Zufall nur über `sim.rng`. Keine Iteration über `Object.keys` von Maps mit unklarer Reihenfolge.
- Nur Dateien anfassen, die das Ticket nennt. Wenn mehr nötig ist: im Ergebnis-Abschnitt begründen.
- Stationen 1 und 2 bleiben flach: `MeshBasicMaterial`, `toneMapped: false`.

## Abgabe-Regeln (NS-024)

`npm run build` erzeugt eine einzige `dist/index.html` mit inline Modul-Script. Sie läuft per `file://` in Chrome, Firefox und Safari (geprüft 21.12.2026). Damit das so bleibt:

- Keine getrennten Dateien zur Laufzeit: kein `fetch()` lokaler Dateien, kein dynamisches `import()` von Pfaden.
- Worker nur inline: `import SimWorker from './sim.worker.js?worker&inline'`
- WASM als Base64 einbetten, `WebAssembly.instantiate(bytes)` statt `instantiateStreaming(fetch(...))`
- Bilder/Texturen per `import url from './x.png'` (wird durch `assetsInlineLimit` zur Data-URL) oder prozedural. Keine Pfade aus `public/`.
- Nach jedem Meilenstein `npm run build` und `dist/index.html` per Doppelklick öffnen.

## Prüfen

- `npm run dev` → `http://localhost:5173`
- `node --test src/sim/` für die Sim
- `node tools/record.mjs <sekunden> <datei.mp4>` für Videos (ab NS-010)
- Debug-Tasten (ab NS-041): `D` freie Kamera, `1–9` Checkpoint, `P` Pause, `N` Notizen

## Wenn du fertig bist

Hänge an das Ticket einen Abschnitt `## Ergebnis` an: was gemacht wurde, welche Dateien, wie geprüft (Befehl + Ausgabe oder Screenshot-Pfad), was offen bleibt. Verschiebe das Ticket **nicht** nach `done/`. Das macht der Mensch nach dem Review.

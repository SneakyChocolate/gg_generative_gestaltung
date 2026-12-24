# Agent context (required reading before every ticket)

This document + the ticket = everything an agent needs to implement it. If they conflict, the ticket wins.

## Project in three sentences

Final submission „Natural Selection – vier Jahre in einer Szene“ (Generative Gestaltung, submission 08.02.2027). A Three.js scene with three stations that show the same rule system (ants, pheromones, genes, natural selection) at three stages of development: 2022 flat circles, 2024 dense 2D with pheromone roads, today 3D ants on soil. One continuous camera ride leads through all three; no interaction.

## Direction since 24.12.2026 (takes precedence over konzept.md and ROADMAP.md)

- Stations 2 and 3 are **the same colony at the same place**. Station 2 transforms into station 3 (NS-082). There is no third plate.
- The detailed studio ant is shown off: full model in close-up, baked versions of the same model for the rest (NS-083, NS-039).
- Genes shape the body (NS-084). Finale: ancestor and descendant (NS-088), then the split picture (NS-052).
- Station 3 has a nest mound, berries and seeds, and surroundings without an edge (NS-085 to 087).
- **No predator.** Selection comes from starvation. The grading point for flight/hunting does not apply to this assignment.

Background if needed: [../ressources/konzept.md](../ressources/konzept.md) · Plan: [../ROADMAP.md](../ROADMAP.md) · Sketch: [../demo.html](../demo.html)

## Tech stack (decided)

- **Three.js 0.160.0** (same version as ha5 and ant-studio), via npm, not CDN.
- **Vite** as dev server and build. Submission = one file via `vite-plugin-singlefile`; it must run via `file://`.
- **Simulation in plain JS** with typed arrays. No backend. Zig/WASM only after the performance gate (NS-023).
- **Tests:** `node --test` (built in), no test frameworks.
- No further dependencies without asking first. `lil-gui` comes from `three/addons/libs/lil-gui.module.min.js`.

## Folder structure

```
nille-endabgabe/
  index.html            Entry point (Vite)
  src/
    main.js             Scene, stations, loop
    sim/                Rule system. NO three, NO DOM, NO Math.random
      rng.js  params.js  sim.js  agents.js  field.js  movement.js  food.js  life.js  stats.js
      *.test.js
    render/             station1.js  station2.js  station3/…  charts.js
    director/           camera.js  overlay.js
    look/               lights.js  post.js
  tools/                record.mjs  sweep.mjs  soak.mjs
  tickets/              this system
```

## Coordinates and units (binding for all)

- **Sim world:** square, edge length `W = 4000` sim units, origin at the center, `x, y ∈ [-2000, 2000]`. The sizes come from the original (nest radius 300, sight 300–500, chunk 1000).
- **Heading:** radians, `0` = +x, grows toward +y. Movement: `x += cos(h)·v·dt`, `y += sin(h)·v·dt`.
- **Tick:** fixed sim step `SIM_HZ = 30`, `dt = 1/30`. Render at display rate (120 Hz on the presentation laptop). Accumulator loop, at most 4 sim steps per frame.
- **Three scene:** y up. Station s sits at `(X_s, 0, 0)` with `X_1 = -40, X_2 = X_3 = 0` (from NS-081 on; before that `X_3 = 40`), area 30×30.
- **Conversion sim → Three:** `S = 30 / 4000`. `three.x = X_s + x·S`, `three.z = y·S`. Yaw of a model with forward axis +x: `rotation.y = -h`.
- **Models:** forward axis +x, up +y. Models that deviate get a fixed offset.

## Sim API (contract between sim/ and render/)

```js
const sim = createSim(params, seed);
sim.step();              // one tick, dt = 1/SIM_HZ
sim.stepMany(n);
sim.reset(seed);
sim.agents;              // structure-of-arrays, length = capacity, valid are [0, count)
                         // count, id, x, y, heading, energy, age, odometer, tSinceSource,
                         // gSpeed, gSight, gDrunk, gSize, job, carrying
sim.field;               // { n, data: Float32Array(n*n*3) }, channels 0 blue (searching), 1 white (returning home), 2 green (food)
sim.food;                // [{ x, y, amount }]
sim.nest;                // { x, y, radius, stock, capacity }
sim.clock;               // { tick, day, dayProgress, isNight }
sim.stats;               // arrays per day, see NS-015
```

- Jobs: `0 = Porter (royalblue)`, `1 = Vision Scout (green)`, `2 = Speed Scout (palegreen)`.
- Removing an agent: swap with the last valid index. Renderers must therefore **not** rely on indices, but on `id` or on values such as `odometer`.
- Parameters per station in `src/sim/params.js`: `PARAMS.s1`, `PARAMS.s2` (`PARAMS.s3` disappears with NS-081). Same code, different constants.

## Reusable code in the repo

Copy instead of import: the submission ZIP must run on its own. Name the source in a comment at the top of the file.

| What | Where |
|---|---|
| `mulberry32`, `noise2`, `fbm3`, `erodedFbm`, `ridged`, `poissonDisk`, `smoothMin`, `smoothstep` | `../../ha5/noise.js` |
| Rocks (fbm-deformed icosahedron) | `../../ha5/rocks.js` |
| Terrain mesh from `heightAt` | `../../ha5/terrain.js` |
| Camera checkpoints, Catmull-Rom + slerp, localStorage | `../../ha5/camera-path.js`, `../../ha5/camera-path.json` |
| Follow camera | `../../ha5/follow-cam.js` |
| Performance overlay (GPU timer, benchmark `?bench=`) | `../../ha5/perf.js` |
| Debug panel | `../../ha5/debug.js` |
| Zig→WASM sim + loader | `../../ha5/zig/`, `../../ha5/wasm.js`, `../../ha5/zig-implementation.md` |
| Detailed ant model `createAnt(form, presetName)`, `PRESETS` | `../ant-studio/ant-v2.js`, `../ant-studio/ant.js` |
| Postprocessing chain (AgX, Bokeh, Bloom, OutputPass) | `../ant-studio/index.html` from line 138 |
| Recording with Playwright + ffmpeg | NS-010 |

## Code rules

- **No inline comments.** Self-explanatory names. Exception: source references (paper, formula) at the top of the file or above a function.
- Smallest solution that meets the ticket. No abstraction for later, no configuration that is not required.
- `sim/` is deterministic: same seed + same params = identical state. Randomness only via `sim.rng`. No iteration over `Object.keys` of maps with unclear order.
- Only touch files the ticket names. If more is needed: justify it in the Result section.
- Stations 1 and 2 stay flat: `MeshBasicMaterial`, `toneMapped: false`.

## Submission rules (NS-024)

`npm run build` produces a single `dist/index.html` with an inline module script. It runs via `file://` in Chrome, Firefox and Safari (checked 21.12.2026). To keep it that way:

- No separate files at runtime: no `fetch()` of local files, no dynamic `import()` of paths.
- Workers inline only: `import SimWorker from './sim.worker.js?worker&inline'`
- Embed WASM as Base64, `WebAssembly.instantiate(bytes)` instead of `instantiateStreaming(fetch(...))`.
- Images/textures via `import url from './x.png'` (becomes a data URL through `assetsInlineLimit`) or procedural. No paths from `public/`.
- After every milestone run `npm run build` and open `dist/index.html` by double-clicking.

## Checks

- `npm run dev` → `http://localhost:5173`
- `node --test src/sim/` for the sim
- `node tools/record.mjs <sekunden> <datei.mp4>` for videos (from NS-010)
- Debug keys (from NS-041): `D` free camera, `1–9` checkpoint, `P` pause, `N` notes

## When you are done

Append a section `## Result` to the ticket: what was done, which files, how it was checked (command + output or screenshot path), what stays open. Do **not** move the ticket to `done/`. The human does that after review.

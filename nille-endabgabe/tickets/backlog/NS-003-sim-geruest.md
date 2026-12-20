# NS-003 Sim-Gerüst: Agenten-Speicher, Params, createSim

Meilenstein: M1 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-002

## Ziel

`createSim(params, seed)` existiert mit der API aus CONTEXT.md. Agenten liegen als Struktur-of-Arrays vor, `step()` erhöht nur die Uhr.

## Kontext

Bis zu 5000 Agenten pro Sim, drei Sims gleichzeitig. Typed Arrays statt Objekten: weniger Garbage, später direkt an WebGL oder WASM übergebbar.

## Umsetzung

1. `agents.js`: `createAgents(capacity)` mit
   - `Float32Array`: `x, y, heading, energy, age, odometer, tSinceSource, gSpeed, gSight, gDrunk, gSize`
   - `Uint8Array`: `job, carrying`
   - `Uint32Array`: `id`
   - `count`, `nextId`
   - `spawn(fields)` → Index, setzt `id = nextId++`
   - `remove(i)`: kopiert alle Felder von `count-1` nach `i`, `count--`
2. `params.js`: `PARAMS = { s1, s2, s3 }` mit `capacity`, `startCount` (50 / 500 / 500), `worldSize: 4000`, `fieldN: 256`, Gen-Grenzen. Gen-Grenzen aus dem Original: `drunk 1.0–3.5`, `sight 300–500`. Vorschläge: `speed 60–120` Einheiten/s, `size 0.8–1.2`. Alle anderen Konstanten kommen mit ihren Tickets dazu.
3. `sim.js`: `createSim(params, seed)` erzeugt `rng`, `agents`, `clock = { tick: 0 }`, spawnt `startCount` Agenten im Nest (Position gleichverteilt im Nest-Radius, Heading zufällig, Gene gleichverteilt in ihren Grenzen, Job gleichverteilt). `step()` erhöht `clock.tick`, `stepMany(n)`, `reset(seed)`.
4. `sim.nest = { x: 0, y: 0, radius: 300, stock: 0, capacity: params.capacity }`.

## Dateien

Neu: `src/sim/agents.js`, `src/sim/params.js`, `src/sim/sim.js`, `src/sim/agents.test.js`.

## Fertig, wenn

- [ ] Test: `spawn` 3×, `remove(0)` → `count === 2`, Index 0 enthält jetzt die Werte des alten Index 2 inklusive `id`
- [ ] Test: `createSim(PARAMS.s2, 1)` und `createSim(PARAMS.s2, 1)` haben identische `x`-Arrays
- [ ] Keine Abhängigkeit zu `three` in `src/sim/` (`grep -r "three" src/sim` leer)

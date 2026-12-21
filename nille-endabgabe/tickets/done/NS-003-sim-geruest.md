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

- [x] Test: `spawn` 3×, `remove(0)` → `count === 2`, Index 0 enthält jetzt die Werte des alten Index 2 inklusive `id`
- [x] Test: `createSim(PARAMS.s2, 1)` und `createSim(PARAMS.s2, 1)` haben identische `x`-Arrays
- [x] Keine Abhängigkeit zu `three` in `src/sim/` (`grep -r "three" src/sim` leer)

## Ergebnis

Dateien:

- neu `src/sim/agents.js`: `createAgents(capacity)` mit den Typed Arrays aus dem Ticket, `count`, `nextId`, `capacity`, `spawn(fields)` (nicht übergebene Felder werden auf 0 gesetzt, weil der Slot alte Werte eines entfernten Agenten enthalten kann), `remove(i)` per Swap mit dem letzten Index.
- neu `src/sim/params.js`: `PARAMS.s1/s2/s3` mit `capacity: 5000`, `startCount` 50/500/500, `worldSize: 4000`, `fieldN: 256`, `genes: { speed: [60, 120], sight: [300, 500], drunk: [1.0, 3.5], size: [0.8, 1.2] }`.
- neu `src/sim/sim.js`: `createSim(params, seed)` mit `rng`, `agents`, `nest`, `clock = { tick }`, `step()`, `stepMany(n)`, `reset(seed)`. Spawn im Nest: Abstand `radius·sqrt(u)` (gleichverteilt in der Fläche), Winkel und Heading in `[0, 2π)`, Gene gleichverteilt in ihren Grenzen, Job `rng.int(3)`.
- neu `src/sim/agents.test.js`: die zwei Pflichttests, dazu `step` ändert nur die Uhr und `reset(seed)` stellt den Startzustand wieder her.

Geprüft:

- `npm test` → `tests 6, pass 6, fail 0` (inkl. NS-002).
- `grep -r "three" src/sim` → keine Treffer (Exit 1). `grep -rn "Math.random" src/sim` → keine Treffer.
- Gegenprobe `createSim(PARAMS.s2, 1)`: `count 500`, max. Abstand zum Nest 299.9, Jobs 147/174/179, `gSpeed` 60.0–119.8, `id` 0…499, Seed 2 liefert andere Positionen.

Abweichungen / offen:

- `capacity` ist für alle Stationen 5000 (Obergrenze aus dem Kontext), das Ticket nennt keinen Wert pro Station.
- `sim.field`, `sim.food`, `sim.stats` und `clock.day/dayProgress/isNight` aus der CONTEXT-API fehlen noch, sie kommen mit ihren Tickets.
- `energy`, `age`, `odometer`, `tSinceSource`, `carrying` starten bei 0. Startenergie gehört ins Lebens-Ticket.
- `spawn` prüft `capacity` nicht. Ist das Array voll, läuft `count` über die Länge hinaus. Sollte das Wachstums-Ticket abfangen.
- `reset` erzeugt neue Arrays und Objekte. Renderer sollten `sim.agents` deshalb jeden Frame neu lesen und keine Referenz darauf behalten.

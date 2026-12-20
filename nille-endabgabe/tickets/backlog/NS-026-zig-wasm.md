# NS-026 Heiße Schleifen nach Zig/WASM

Meilenstein: M3 · Kategorie: sim · Priorität: P2 (nur wenn NS-023 es verlangt) · Größe: L · Bearbeiter: agent · Abhängig von: NS-023

## Ziel

`updateField` und `moveAgents` laufen als Zig→WASM auf denselben Speicherbereichen. JS ruft nur noch auf.

## Kontext

In `../../ha5/` gibt es eine fertige Zig/WASM-Sim (Fischschwarm, 2000 Agenten): `zig/build.zig`, `zig/src/sim.zig`, Loader `wasm.js`, Doku `zig-implementation.md`. Build-Setup, Speicher-Layout (Typed-Array-Views auf `memory.buffer`) und Loader von dort übernehmen.
Nur portieren, was das Gate als langsam belegt. Der Rest bleibt JS.

## Umsetzung

1. `zig/` in `nille-endabgabe/` mit `build.zig` nach ha5-Vorbild (`wasm32-freestanding`, `ReleaseFast`).
2. Exporte: `field_update(ptr, n, dt, tau0, tau1, tau2, diffuse)`, `agents_move(...)` auf SoA-Pointern.
3. Die Typed Arrays aus `agents.js` und `field.js` liegen bei aktivem WASM als Views im WASM-Speicher (Fabrik-Funktion wählt den Speicher).
4. Zufall: deterministisch bleiben. Entweder Zig-PRNG mit Seed aus `sim.rng` pro Tick, oder Zufallszahlen in JS vorab erzeugen und als Array übergeben.
5. `.wasm` als Base64 einbetten (NS-024).
6. JS-Version bleibt als Referenz. Test vergleicht beide.

## Fertig, wenn

- [ ] Test: JS- und WASM-Pfad liefern nach 1000 Ticks dasselbe Feld (Toleranz 1e-5, Float-Reihenfolge)
- [ ] Messung wie NS-023, Speed-up im Ergebnis
- [ ] Build läuft per `file://`

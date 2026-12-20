# NS-007 Headless-Runner und Determinismus-Test

Meilenstein: M1 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-006

## Ziel

Eine Sim läuft ohne Browser im Terminal, gibt eine Kurzzusammenfassung aus, und ein Test beweist Determinismus.

## Umsetzung

1. `tools/run.mjs`: `node tools/run.mjs --station s2 --seed 1 --seconds 300` → alle 10 Sim-Sekunden eine Zeile: Zeit, Population, Nest-Vorrat, Summe der Feld-Kanäle, ms pro Tick (Mittel).
2. `src/sim/sim.test.js`: Zwei Sims, gleicher Seed, je 3000 Ticks → Hash über alle Agenten-Arrays und das Feld identisch. Anderer Seed → anderer Hash. Hash: FNV-1a über die Bytes der Typed Arrays (`new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)`).

## Formeln

FNV-1a 32 bit: `h = 2166136261`, pro Byte `h ^= b; h = Math.imul(h, 16777619) >>> 0`.

## Dateien

Neu: `tools/run.mjs`, `src/sim/sim.test.js`.

## Fertig, wenn

- [ ] `node tools/run.mjs --station s2 --seed 1 --seconds 300` läuft durch, Ausgabe ins Ergebnis kopieren
- [ ] Determinismus-Test grün
- [ ] ms pro Tick für s2 notiert (Basis für das Performance-Gate NS-023)

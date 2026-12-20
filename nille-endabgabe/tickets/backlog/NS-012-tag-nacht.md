# NS-012 Tag-Nacht-Zyklus

Meilenstein: M2 · Kategorie: sim · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-011

## Ziel

Die Sim hat Tage. Nachts gehen Ameisen heim, bei Tagesanbruch passieren Fütterung, Geburten und der Statistik-Eintrag.

## Kontext

Im Original geplant, nie gebaut: „Tageszyklus, Hunger, Fortpflanzung und Mutation in der Nacht“ (README und TODOs im Repo). Diese Endabgabe macht das zum ersten Mal fertig.
Ein Tag ist der Takt der Diagramme in Station 1 (ein Datenpunkt pro Tag). Die Kamera hält ~8 s pro Station, darum sind Tage kurz.

## Umsetzung

- `sim.clock = { tick, day, dayProgress, isNight }`, `DAY_SECONDS = 6`, `NIGHT_FRACTION = 0.35`. `isNight = dayProgress > 1 − NIGHT_FRACTION`.
- Nachts: Alle Agenten haben das Nest als Ziel (Seek wie beim Tragen), legen kein Pheromon.
- Übergang Nacht → Tag ruft `onDawn(sim)` in genau dieser Reihenfolge auf:
  1. Fütterung aus `nest.stock` (NS-013)
  2. Fortpflanzung (NS-013)
  3. Statistik-Eintrag (NS-015)
  4. `day++`
- Zuständig für die Reihenfolge ist `sim.js`. Die einzelnen Schritte bleiben in ihren Dateien.

## Dateien

Geändert: `src/sim/sim.js`, `src/sim/movement.js` oder `src/sim/food.js` (Nacht-Ziel), `src/sim/params.js`.

## Fertig, wenn

- [ ] Test: Nach `3·DAY_SECONDS·SIM_HZ` Ticks ist `day === 3`, `onDawn` lief genau 3×
- [ ] Debug-Viewer: Bei Nacht laufen sichtbar alle heim, Hintergrund wird dunkler (Viewer-Anpassung erlaubt)

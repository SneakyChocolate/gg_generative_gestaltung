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

- [x] Test: Nach `3·DAY_SECONDS·SIM_HZ` Ticks ist `day === 3`, `onDawn` lief genau 3×
- [x] Debug-Viewer: Bei Nacht laufen sichtbar alle heim, Hintergrund wird dunkler (Viewer-Anpassung erlaubt)

## Ergebnis

Dateien:

- geändert `src/sim/sim.js`: `clock = { tick, day, dayProgress, isNight }`. `advanceClock` zählt den Tick hoch, ruft beim Übergang Nacht → Tag (`tick % (DAY_SECONDS·SIM_HZ) === 0`) `onDawn(sim)` auf und setzt danach `dayProgress` und `isNight = dayProgress > 1 − NIGHT_FRACTION`. `onDawn` macht vorerst nur `day++`, die Schritte aus NS-013/NS-015 kommen davor.
- geändert `src/sim/food.js`: Nachts kein Pheromon, keine Pallet-Suche, Nest als Ziel (siehe Abweichung). Wer nachts mit Futter das Nest erreicht, liefert trotzdem ab.
- geändert `src/sim/life.js`: Kosten ×2 für Agenten außerhalb des Nests bei Nacht (NS-011).
- geändert `src/sim/params.js`: `NIGHT_FRACTION 0.35` (`DAY_SECONDS 6` schon seit NS-011).
- geändert `src/sim/sim.test.js`: zwei neue Tests (Tag 3 nach `3·180` Ticks mit genau 3 Tageswechseln; nachts suchen alle mit Nest in Sicht das Nest, das Feld wächst nicht).
- geändert `src/sim/food.test.js`, `src/sim/movement.test.js`: Der Straßen-Test (NS-006) und „no agent leaves the world“ (NS-005) laufen jetzt mit `WITHOUT_LIFE_CYCLE` (keine Nacht, Kosten 0, kein Altern). Sie prüfen Straßen und Bewegung. Mit Nacht und Tod scheitern sie am Aussterben (Verhältnis 0.008, max. Abstand 1036 statt 2000), nicht an dem, was sie testen sollen.

**Abweichung: Nest als Ziel nur in Sichtweite.** Gebaut ist „Seek wie beim Tragen“: Ein Träger steuert das Nest an, wenn es in Sichtweite ist. Die wörtliche Lesart (jeder steuert nachts das Nest an, egal wie weit weg) habe ich gemessen und verworfen. Bei 3.9 s Tag und 60–120 Einheiten/s zieht jede Nacht alle zurück, kein Agent kommt je weiter als 900 vom Nest weg, und nur das nahe Pallet (20 Einheiten) wird je geleert. Messung mit unsterblichen Agenten über 120 s, alle 20 s, Vorrat/Agenten > 900 vom Nest, Seed 1:

```
keine Nacht       25/219  78/291 117/320 157/346 197/349 227/378
Nacht wörtlich    20/0    20/0    20/0    20/0    20/0    20/0
Nacht in Sicht    22/109  49/139  64/151  83/174 103/170 120/178
```

Ein zusätzlicher Wechsel auf die Spur-Gewichte der Träger (Blau folgen) brachte nichts (Vorrat 75 statt 120) und ist nicht drin.

Geprüft:

- `npm test` → `tests 22, pass 22, fail 0`.
- Heimkehr headless (s2, Seed 1, Skript im Scratchpad): Anteil im Nest bei Einbruch der Nacht → bei Tagesanbruch 33 % → 57 %, 44 % → 60 %, 52 % → 70 %. Mittlerer Abstand zum Nest sinkt in jeder Nacht (z. B. 492 → 433).

Offen:

- Punkt 2 (Debug-Viewer) nicht gemacht. `src/debug.js` und `debug.html` durfte ich in diesem Durchgang nicht anfassen, weil parallel daran gearbeitet wird. Für den dunkleren Hintergrund reicht im Viewer z. B. `BACKGROUND` mit `sim.clock.isNight` zu skalieren. Die Infozeile zeigt `Tag` jetzt ohnehin, weil `clock.day` existiert.
- Tage sind sehr kurz im Verhältnis zur Welt (eine Nacht = 2.1 s ≈ 190 Einheiten Weg). Weit entfernte Ameisen kommen nachts nicht heim und zahlen doppelt. Das ist Selektionsdruck auf Tempo, aber Balancing-Thema (NS-016).


Nachtrag (Review): `src/debug.js` legt nachts `rgba(0,0,20,0.55)` über das Feld. Geprüft mit Playwright, Seed 1: bei t = 5 s dunkel, Ameisen sammeln sich am Nest.

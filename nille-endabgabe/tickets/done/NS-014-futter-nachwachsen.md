# NS-014 Futter wächst nach

Meilenstein: M2 · Kategorie: sim · Priorität: P1 · Größe: S · Bearbeiter: agent · Abhängig von: NS-006

## Ziel

Leere Futterquellen erscheinen nach einer Weile an einem neuen Ort. Straßen sterben ab und entstehen neu, die Welt bleibt in Bewegung.

## Kontext

Ohne Nachwachsen ist nach einigen Minuten alles leer gefressen, und jeder Lauf endet gleich (alle tot). Mit Nachwachsen an **neuen** Orten sieht man über die Zeit, wie Straßen verschwinden (Verdunstung) und sich neue bilden. Gut für das Endbild (NS-051).

## Umsetzung

- In `food.js`: Pallet mit `amount = 0` bekommt `respawnAt = time + rng.range(RESPAWN_MIN, RESPAWN_MAX)`.
- Ist die Zeit erreicht: neue Position (gleiche Regel wie in `createFood`, Abstand > 900 zum Nest), `amount = 20`.
- Das nahe Pallet (Distanz 600) wächst am selben Ort nach.
- Params: `RESPAWN_MIN = 20`, `RESPAWN_MAX = 60` Sekunden.

## Dateien

Geändert: `src/sim/food.js`, `src/sim/food.test.js`, `src/sim/params.js`.

## Fertig, wenn

- [x] Test: Leeres Pallet ist nach `RESPAWN_MAX` Sekunden wieder voll, an anderer Position
- [x] Debug-Viewer: Nach ~3 min sind andere Straßen sichtbar als nach 1 min (zwei Screenshots ins Ergebnis)

## Ergebnis

Dateien:

- geändert `src/sim/food.js`: `farPosition` (die Regel aus `createFood`: gleichverteilt in der Welt, Abstand > 900 zum Nest), `regrowFood(sim, time)`. Leeres Pallet bekommt `respawnAt = time + rng.range(RESPAWN_MIN, RESPAWN_MAX)`, danach `amount = palletAmount`, ferne Pallets an neuer Position, das nahe Pallet (Index 0) am selben Ort. Aufgerufen am Anfang von `forage`, deshalb ändert sich die Schrittfolge in `sim.js` nicht. Jedes Pallet hat jetzt das Feld `respawnAt` (`null`, solange es Futter hat).
- geändert `src/sim/params.js`: `palletAmount 20` (vorher Konstante `PALLET_AMOUNT` in `food.js`, jetzt Param, damit NS-016 sie einstellen kann), `RESPAWN_MIN 20`, `RESPAWN_MAX 60`.
- geändert `src/sim/food.test.js`: neuer Test; der Scout-Test erwartet `palletAmount − 1` statt fest 19.
- geändert `src/sim/life.test.js`: Die Testläufe setzen die Pallet-Größe jetzt über `palletAmount` statt per Hand.

Geprüft:

- `npm test` → `tests 27, pass 27, fail 0`. Neuer Test: nahes und ein fernes Pallet bei t = 0 geleert, nach `RESPAWN_MIN` s noch leer, nach `RESPAWN_MAX` s beide voll, das ferne an neuer Stelle (> 900 vom Nest), das nahe am alten Ort.

Offen:

- Punkt 2 (zwei Screenshots aus dem Debug-Viewer nach 1 und 3 min): Mit den aktuellen Ticket-Zahlen ist s2 nach ~80 s ausgestorben (siehe NS-013), auf den Bildern wäre nichts zu sehen. Nachgeholt nach NS-016, siehe Nachtrag.

### Nachtrag nach NS-016 (Screenshots)

Den Debug-Viewer durfte ich nicht anfassen. Statt Browser-Screenshots habe ich das Feld headless als PNG gerendert, mit denselben Farben wie `src/debug.js` (blau/weiß/grün additiv, Verstärkung 4, Pallets grün bzw. grau, Nest-Kreis, Agenten in Job-Farbe). Lauf: s2, Seed 1, finale Presets, Skript im Scratchpad (nicht im Repo).

- nach 60 s (Tag 10, 1329 Ameisen): `tickets/img/NS-014-s2-60s.png`
- nach 180 s (Tag 30, 682 Ameisen): `tickets/img/NS-014-s2-180s.png`

![s2 nach 60 s](../img/NS-014-s2-60s.png)
![s2 nach 180 s](../img/NS-014-s2-180s.png)

Nach 3 min führen die meisten Straßen zu anderen Pallets als nach 1 min, z. B. neu ganz nach rechts und nach unten rechts. Mehrere Straßen von 1 min (oben links, unten links) sind verschwunden. Graue Punkte sind leere Pallets, die auf ihr Nachwachsen warten. Straßen laufen gerade, weil Träger per Pfadintegration heimgehen (NS-013).


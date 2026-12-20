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

- [ ] Test: Leeres Pallet ist nach `RESPAWN_MAX` Sekunden wieder voll, an anderer Position
- [ ] Debug-Viewer: Nach ~3 min sind andere Straßen sichtbar als nach 1 min (zwei Screenshots ins Ergebnis)

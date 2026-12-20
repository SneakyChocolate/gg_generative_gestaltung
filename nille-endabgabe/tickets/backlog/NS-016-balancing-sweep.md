# NS-016 Balancing: Parameter-Sweep und Station-Presets

Meilenstein: M2 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-015

## Ziel

Drei Parameter-Sets mit dem gewünschten Charakter, belegt durch Zahlen über viele Seeds:

- **s1 (2022):** stirbt meist innerhalb von 3–8 Tagen aus. Absicht: „bewusst unbalanciert“ (Konzept).
- **s2 (2024):** stabil über ≥ 60 Tage, Population pendelt, Straßen deutlich.
- **s3 (heute):** stabil wie s2, Gene verschieben sich sichtbar über 30 Tage.

## Umsetzung

1. `tools/sweep.mjs --station s2 --seeds 20 --days 60 --set C1=1,1.5,2 --set FOOD_ENERGY=25,35`: alle Kombinationen × Seeds headless laufen lassen, Tabelle ausgeben: Kombination, Anteil überlebt, mittlere Population, Δ der Gen-Mittelwerte zwischen Tag 0 und Ende.
2. Mit dem Sweep die Presets einstellen und in `params.js` eintragen. Station 1 bekommt zusätzlich `pheromoneWeights = 0` (folgt keinen Spuren, legt sie aber für die Optik). Begründung: Die 2022-Version hatte noch keine funktionierenden Straßen. **Mit Philipp abstimmen**, ob das stimmt.
3. Ergebnis-Tabelle ins Ticket.

## Dateien

Neu: `tools/sweep.mjs`. Geändert: `src/sim/params.js`.

## Fertig, wenn

- [ ] Sweep läuft für 20 Seeds × 6 Kombinationen in < 2 min
- [ ] s1: ≥ 70 % der Seeds sterben bis Tag 8 aus
- [ ] s2/s3: ≥ 90 % der Seeds überleben 60 Tage
- [ ] s3: mindestens ein Gen-Mittelwert verschiebt sich in ≥ 70 % der Seeds um > 10 % seines Bereichs

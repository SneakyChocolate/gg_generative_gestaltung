# NS-034 Hindernisse in der Sim

Meilenstein: M4 · Kategorie: sim · Priorität: P1 · Größe: S · Bearbeiter: agent · Abhängig von: NS-033

## Ziel

Ameisen in Station 3 laufen um Steine herum statt durch sie hindurch.

## Kontext

Nur s3 hat Hindernisse (`params.obstacles`, Default `[]`). Die Sim bleibt 2D. Steine sind Kreise in Sim-Koordinaten, geliefert von NS-033 beim Aufbau.

## Umsetzung

In `moveAgents` nach dem Vorwärtsschritt: für jedes Hindernis mit `d < r + MARGIN`:

- Position auf den Kreisrand `r + MARGIN` zurückschieben.
- Heading auf die Tangente setzen, und zwar die Richtung, die näher am alten Heading liegt (Formel).
Brute Force über alle Hindernisse (≤ 20) reicht. Kein Spatial Hash.
`MARGIN = 10`.

## Formeln

Normale `nθ = atan2(y − oy, x − ox)`. Tangenten `nθ ± π/2`. Wähle die mit kleinerem `|atan2(sin(t − h), cos(t − h))|`.

## Dateien

Geändert: `src/sim/movement.js`, `src/sim/movement.test.js`, `src/sim/params.js`.

## Fertig, wenn

- [ ] Test: 10.000 Ticks, kein Agent jemals innerhalb eines Hindernisses
- [ ] Test: Agent, der frontal auf ein Hindernis läuft, kommt dahinter wieder heraus (nicht festgeklebt)
- [ ] Determinismus-Test (NS-007) bleibt grün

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

- [x] Test: 10.000 Ticks, kein Agent jemals innerhalb eines Hindernisses
- [x] Test: Agent, der frontal auf ein Hindernis läuft, kommt dahinter wieder heraus (nicht festgeklebt)
- [x] Determinismus-Test (NS-007) bleibt grün

## Ergebnis

**Dateien:** `src/sim/movement.js` (Abstoßen + Tangente, `OBSTACLE_MARGIN = 10`), `src/sim/params.js` (`obstacles: []` in `shared`), `src/sim/movement.test.js` (zwei Tests). Zusätzlich, wie in NS-033 offen gelassen: `src/sim/food.js` (`farPosition` legt Pallets nur mit Abstand `r + 30` zu jedem Stein, 30 = Kontaktabstand = Pallet-Radius im Renderer) und `src/main.js` (3 Zeilen: `sim.params.obstacles = station3Renderer.obstacles` nach `station3.create`).

**Warum so verdrahtet:** `reset()` baut Agenten, Feld und Futter neu, `params` aber nicht. Hängen die Steine an `sim.params`, überleben sie jeden Reset ohne weiteren Code. Dabei wird das Objekt `PARAMS.s3` selbst verändert. Das ist unschädlich, weil es nur eine s3-Sim gibt.

**Geprüft:**
- `npm test`: 32/32 grün, darunter die beiden neuen Tests (10.000 Ticks mit 8 Steinen im Ring um das Nest: 0 Agenten im Stein, > 1000 Kontakte am Rand; Agent frontal auf Stein mit Ziel dahinter: nie innerhalb, kommt mit `x > 400` hinten heraus) und der Determinismus-Test.
- Zustands-Hash (Agenten + Feld + Futter, 3000 Ticks) für s1/s2/s3, Seeds 1 und 2, vor und nach der Änderung: identisch. Ohne Steine ändert sich nichts, auch die rng-Folge nicht.
- Echte Steine aus `createScatter` (Node), 9000 Ticks: Agenten-Ticks innerhalb eines Steins Seed 1: 59.042 ohne → **0** mit Steinen, Seed 2: 23.881 → **0**. Nachgewachsene Pallets im Stein: ohne Prüfung 1 (Seed 2), mit Prüfung 0.
- Kosten: `moveAgents` bei 1137 Agenten und 8 Steinen 0,375 → 0,407 ms, also **+0,03 ms pro Tick** (ein ganzer s3-Tick ≈ 1,1 ms).
- App (`?seed=1`): `PARAMS.s3.obstacles` hat 8 Einträge, keine Fehler.
- Bild: `img/NS-034-vorher-nachher.png`. Draufsicht auf den meistgekreuzten Stein (Seed 1), rote Linien = Wege der letzten 400 Ticks nach 60 s, gelb = Kollisionskreis. Links ohne Hindernisse laufen die Wege quer durch den Stein, rechts gehen sie außen herum.

**Offen:**
- Der sichtbare Stein ist kleiner als der Kollisionskreis (er sitzt `0.3·r` tief im Boden). Die Ameisen laufen deshalb mit sichtbarer Lücke um den Fels. Falls das stört: in `scatter.js` den Radius auf die Grundfläche skalieren (NS-033-Seite).
- `tools/run.mjs --station s3` läuft ohne Steine, weil die Steine erst im Renderer entstehen.

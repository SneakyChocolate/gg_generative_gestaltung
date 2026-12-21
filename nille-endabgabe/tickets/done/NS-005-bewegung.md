# NS-005 Bewegung: Sensoren, Torkeln, Weltrand

Meilenstein: M1 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-004

## Ziel

Agenten laufen, folgen Pheromonen über drei Sensoren, torkeln je nach Gen `gDrunk` und bleiben in der Welt.

## Kontext

Das Original hatte das Gen `drunkenness` (1.0–3.5): wie stark die Laufrichtung zufällig schwankt. Pheromon-Folgen nach Jones (Physarum) bzw. Sebastian Lague (Ant Simulation): drei Sensoren vor dem Agenten, links, Mitte, rechts. Die Kanal-Gewichte hängen vom Zustand ab und kommen aus NS-006. Hier reicht ein Parameter `weights = [w0, w1, w2]` pro Agent bzw. Zustand.

## Umsetzung

`movement.js`: `moveAgents(sim, dt)`, für jeden Agenten `i`:

1. Sensoren an `h + SA`, `h`, `h − SA` in Distanz `SO` lesen (`sampleWeighted`).
2. Steuern zur stärkeren Seite (kontinuierlich, siehe Formeln).
3. Torkeln: Zufallsdrehung proportional zu `gDrunk`.
4. Ziel in Sicht (Futter oder Nest, kommt aus NS-006 als Ziel-Position oder `null`): Drehung zum Ziel mit begrenzter Rate.
5. Vorwärts: `v = gSpeed` (Job 2 Speed Scout: ×1.4), Position und `odometer += v·dt`.
6. Rand: an der Kante spiegeln (siehe Formeln), Position clampen.

Params: `SA = 0.5 rad`, `SO = 60`, `TURN = 3 rad/s`, `SEEK_TURN = 4 rad/s`, `DRUNK_K = 0.35`.

## Formeln

- Sensor-Steuerung: `h += TURN·dt·(F_L − F_R) / (F_L + F_C + F_R + ε)`, `ε = 1e-4`.
- Torkeln als Random Walk: `h += DRUNK_K·gDrunk·sqrt(dt)·rng.gauss()`. `sqrt(dt)` macht das Verhalten unabhängig von `SIM_HZ`.
- Ziel suchen: `Δ = atan2(sin(h_ziel − h), cos(h_ziel − h))`, `h += clamp(Δ, −SEEK_TURN·dt, SEEK_TURN·dt)`.
- Rand: links/rechts `h = π − h`, oben/unten `h = −h`.

## Dateien

Neu: `src/sim/movement.js`, `src/sim/movement.test.js`. Geändert: `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [x] Test: Agent mit `gDrunk = 0`, ohne Feld und Ziel läuft exakt geradeaus
- [x] Test: Pheromonspur rechts vom Agenten → Agent dreht innerhalb von 1 s nach rechts
- [x] Test: Nach 10.000 Ticks ist kein Agent außerhalb `[-2000, 2000]²`
- [x] Höheres `gDrunk` ergibt messbar größere Streuung der Endpositionen (Test mit 200 Agenten, gleichem Seed)

## Quellen

- Jones 2010 (siehe NS-004): Sensor Angle, Sensor Offset, Rotation Angle
- Sebastian Lague, *Coding Adventure: Ant and Slime Simulations* (YouTube, 2021)
- Reynolds 1999, *Steering Behaviors For Autonomous Characters*, GDC. Seek und Wander

## Ergebnis

Dateien:

- neu `src/sim/movement.js`: `moveAgents(sim, dt)` mit den sechs Schritten aus dem Ticket in dieser Reihenfolge (Sensoren, Torkeln, Ziel, Vorwärts + `odometer`, Rand spiegeln + clampen). Heading wird am Ende auf `[−π, π]` gewickelt, damit es bei vielen Umkehrungen (`+π` in NS-006) nicht unbegrenzt wächst.
- neu `src/sim/movement.test.js`: die vier Pflichttests.
- geändert `src/sim/params.js`: `SA 0.5`, `SO 60`, `TURN 3`, `SEEK_TURN 4`, `DRUNK_K 0.35`, `speedScoutBoost 1.4`, `weights` pro Zustand (Index = `carrying`): `[[0, 1, 2], [1, 0, 0]]` (Werte aus NS-006).
- geändert `src/sim/sim.js`: `sim.target = { active, x, y }` (Typed Arrays, Länge `capacity`) als Ziel-Schnittstelle für NS-006; `step` ruft `moveAgents` vor `updateField`.
- geändert `src/sim/agents.test.js`: Der NS-003-Test „step advances the clock only“ prüfte, dass sich `x` nicht ändert. Das gilt ab jetzt nicht mehr, der Test prüft nur noch die Uhr.

Geprüft:

- `npm test` → `tests 13, pass 13, fail 0`.
- Geradeaus: `gDrunk 0`, Heading 0.3, 300 Ticks → Heading bitgleich, `y/x = tan(0.3)` auf 1e-5, `odometer = 800`.
- Spur rechts (Band bei `y ∈ [−100, −20]`): nach 30 Ticks Heading < −0.1.
- 10.000 Ticks s2 (Feld n = 64 für Tempo): 0 Agenten außerhalb, in jedem Tick geprüft; max. |x|,|y| = 2000, der Rand wird also wirklich erreicht.
- Streuung (Std. der Endpositionen um den Schwerpunkt, 200 Agenten, Heading 0, gleicher Seed): nach 1 s `gDrunk 1` → 16.1, `gDrunk 3.5` → 44.5.

Abweichungen / offen:

- Der Streuungstest misst nach 1 s, nicht nach längerer Zeit. Nach 10 s dreht sich das Verhältnis um (412.8 vs 360.7): Stark torkelnde Ameisen verlieren ihre Richtung so schnell, dass sie in der Nähe bleiben, wenig torkelnde laufen weit auseinander. Für das Balancing (NS-016) heißt das: hohes `gDrunk` = kleiner Suchradius.
- Job-Faktor für Speed Scouts als Param `speedScoutBoost` statt fest im Code, damit der Sweep ihn findet.


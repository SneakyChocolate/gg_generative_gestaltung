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

- [ ] Test: Agent mit `gDrunk = 0`, ohne Feld und Ziel läuft exakt geradeaus
- [ ] Test: Pheromonspur rechts vom Agenten → Agent dreht innerhalb von 1 s nach rechts
- [ ] Test: Nach 10.000 Ticks ist kein Agent außerhalb `[-2000, 2000]²`
- [ ] Höheres `gDrunk` ergibt messbar größere Streuung der Endpositionen (Test mit 200 Agenten, gleichem Seed)

## Quellen

- Jones 2010 (siehe NS-004): Sensor Angle, Sensor Offset, Rotation Angle
- Sebastian Lague, *Coding Adventure: Ant and Slime Simulations* (YouTube, 2021)
- Reynolds 1999, *Steering Behaviors For Autonomous Characters*, GDC. Seek und Wander

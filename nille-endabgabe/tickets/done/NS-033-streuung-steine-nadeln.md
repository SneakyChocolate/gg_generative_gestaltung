# NS-033 Streuung: Steine, Nadeln, Pflanzen

Meilenstein: M4 · Kategorie: render-s3 · Priorität: P1 · Größe: M · Bearbeiter: agent · Abhängig von: NS-031

## Ziel

Der Boden bekommt Maßstab und Leben: Steine, Fichtennadeln, wenige Keimlinge, natürlich verteilt und pro Seed anders.

## Kontext

Aus Ameisensicht ist ein Kiesel ein Felsen und eine Nadel ein Baumstamm. Gerade die Nadeln machen sofort klar, dass das Waldboden ist, und sind billig (Instancing).
`poissonDisk(width, height, minDist, random, tries)` und Felsen-Erzeugung gibt es in `../../ha5/noise.js` und `../../ha5/rocks.js`.

## Umsetzung

- **Steine** (8–14): Positionen per Poisson-Disk (`minDist = 3`), Abstand ≥ 2 zum Nest und zu Pallets (die Sim-Positionen über `S` umrechnen). Geometrie wie `ha5/rocks.js`: `IcosahedronGeometry(r, 2)` → Vertices entlang der Normale mit `fbm3` verschieben → `y` × 0.6 → `mergeVertices` → `computeVertexNormals`. Grau-braun, `roughness 0.9`. Halb eingesunken: `y = heightAt − 0.3·r`.
- **Nadeln** (~3000): ein `InstancedMesh` aus `CylinderGeometry(0.006, 0.006, 0.35, 4)`, flach liegend, Yaw zufällig, leichte Neigung nach `normalAt`. Farbe pro Instanz zwischen `#7a4a24` (alt) und `#a8743a` (frisch). Gleichverteilt mit Clustern (Dichte ∝ `0.5 + 0.5·noise2`).
- **Keimlinge** (P2, 10–20): zwei kleine Blätter auf einem Stiel, Poisson `minDist = 2`.
- Die Steine gehen als Hindernisse an die Sim (NS-034): `obstacles = [{ x, y, r }]` in Sim-Koordinaten exportieren.

## Formeln

Bridson: Hintergrund-Grid mit Zellgröße `r/√2`, bis zu `k` Kandidaten im Ring `[r, 2r]` um aktive Punkte.

## Dateien

Neu: `src/render/station3/scatter.js`. Geändert: `src/render/station3/index.js` (oder wo Station 3 zusammengebaut wird).

## Fertig, wenn

- [x] Zwei Seeds → andere Verteilung
- [x] Nadeln = 1 Draw-Call
- [x] Nichts liegt auf Nest oder Pallets
- [x] Screenshot Übersicht + Nahaufnahme

## Quellen

- Bridson 2007, *Fast Poisson Disk Sampling in Arbitrary Dimensions*, SIGGRAPH Sketches

## Ergebnis

**Dateien:** neu `src/render/station3/scatter.js`. Geändert: `src/render/station3/index.js` (Streuung einhängen, `obstacles` am Rückgabeobjekt).

**API für NS-034:** `station3.create(scene, sim, origin, seed).obstacles` ist ein Array `[{ x, y, r }]` in **Sim-Koordinaten** (Ursprung Stationsmitte, `r` = Radius des Steins in Sim-Einheiten, ca. 33–113). Es steht fest, sobald der Renderer gebaut ist, und hängt nur vom Seed und von den Start-Pallets ab. Beispiel Seed 1: `{ x: 385, y: 647, r: 92 }`. Intern: `createScatter(sim, field, seed)` → `{ group, rocks, obstacles }`.

**Umsetzung:**
- Steine: Bridson-Poisson (`minDist = 3`) auf 27×27 (nicht auf dem Rand), 8–14 Stück, Radius 0.25–0.85. Geometrie wie ha5 (`fbm3` entlang der Normale, `y·0.6`, `mergeVertices`, `computeVertexNormals`), alle Steine zu **einem** Mesh zusammengeführt. Sitzen bei `heightAt − 0.3·r`.
- Nadeln: 3000, ein `InstancedMesh`. Dichte ∝ `noise2²` (Frequenz 0.3), dadurch echte Cluster. Farbe pro Instanz zwischen `#7a4a24` und `#a8743a`, Länge ±20 %.
- Keimlinge (P2): Stiel + zwei Blätter als ein `InstancedMesh`, Poisson `minDist = 2`, 10–20 Stück.

**Abweichungen:**
- Abstand zu Pallets: gemessen **Mitte Stein → Mitte Pallet ≥ 2**, zum Nest **Rand → Rand ≥ 2**. s3 hat 91 Pallets. Mit „Rand → Rand ≥ 2“ blieben je nach Seed nur 2–8 Plätze, also weniger als die geforderten 8. Gemessene Werte: Nest-Lücke ≥ 2.5, nächstes Pallet ≥ 2.04.
- Nadeldicke `0.012` statt `0.006`: Bei 0.006 waren die Nadeln aus der Übersicht unsichtbar und wirkten nah dran wie Draht. Begründung über reale Proportionen: Fichtennadel ≈ 1 mm dick, Waldameise ≈ 8 mm = 0.2 Einheiten, also ≈ 0.025 Durchmesser. Die 4 Segmente passen sogar zur Biologie, Fichtennadeln sind vierkantig.
- Die Neigung der Nadeln kommt nicht aus `normalAt`, sondern aus den Höhen an beiden Enden. Die Nadel liegt so auf zwei Punkten auf und steckt nicht in den Krümeln.
- Steine `IcosahedronGeometry(r, 3)` statt Detail 2, weil sie mit Detail 2 wie glatte Kugeln wirkten (≤ 14 × 1280 Dreiecke).

**Geprüft** (Playwright-Skript, SwiftShader, Seeds 1 und 2, Pallets/Nest als Marker eingeblendet):
- Seed 1: 8 Steine, 16 Keimlinge. Seed 2: 12 Steine, 11 Keimlinge. Verteilung von oben sichtbar verschieden.
- Nadeln: `renderer.info` zeigt mit nur dem Nadel-Mesh sichtbar 1 Draw-Call.
- 0 von 3000 Nadeln auf Nest oder Pallet (Prüfung über die Instanzmatrizen), kein Stein näher als oben angegeben, keine Keimlinge auf Nest oder Pallets (Draufsicht).
- Aufbau Station 3 komplett (Terrain + Streuung): 53–63 ms.
- Bild: `img/NS-033-uebersicht-nah.png` (oben Übersicht, unten Nahaufnahme mit Stein, Nadeln, Keimling).

**Offen:**
- Nachwachsende Pallets (`food.js`, `farPosition`) können später auf einem Stein landen. NS-034 sollte `farPosition` gegen `obstacles` prüfen.
- Die Sim wird in `main.js` vor dem Renderer gebaut. NS-034 muss `obstacles` nach dem Aufbau an `sim.params` hängen (oder die Reihenfolge ändern).
- Steine wirken im vorläufigen Licht etwas bläulich (Hemisphere-Himmel). Das klärt NS-043.

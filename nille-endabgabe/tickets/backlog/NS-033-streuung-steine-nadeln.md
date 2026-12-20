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

- [ ] Zwei Seeds → andere Verteilung
- [ ] Nadeln = 1 Draw-Call
- [ ] Nichts liegt auf Nest oder Pallets
- [ ] Screenshot Übersicht + Nahaufnahme

## Quellen

- Bridson 2007, *Fast Poisson Disk Sampling in Arbitrary Dimensions*, SIGGRAPH Sketches

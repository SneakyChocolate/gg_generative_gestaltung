# NS-035 Low-Poly-Ameise für die Masse

Meilenstein: M4 · Kategorie: render-s3 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-009

## Ziel

Eine einzige `BufferGeometry` einer Ameise mit ≤ 800 Dreiecken, die in einem `InstancedMesh` hunderte Male gezeichnet wird. Sie hat die Attribute, die die Laufanimation (NS-036) und die Gen-Färbung (NS-037) brauchen.

## Kontext

Das detaillierte Modell (`../ant-studio/ant-v2.js`, `createAnt`) ist für die Hero-Ameise da (NS-039) und zu schwer für die Masse. Proportionen und Farben vom Preset `'Rote Waldameise'` aus `../ant-studio/ant.js` (`PRESETS`) übernehmen, damit Masse und Hero dieselbe Art sind.
Konvention: Vorwärtsachse +x, oben +y, Länge ~1 in Modell-Einheiten (skaliert wird in NS-037).

## Umsetzung

- Körper: Kopf, Mesosoma, Petiolus, Gaster als Ellipsoide (`SphereGeometry` mit wenigen Segmenten, skaliert). Mandibeln weglassen.
- 6 Beine: je zwei Zylinder (Femur schräg nach außen oben, Tibia nach unten bis `y = 0`). Wurzel (Coxa) am Mesosoma.
- 2 Antennen: Schaft + Geißel, je zwei Zylinder.
- Alle Teile mit `mergeGeometries` zu einer Geometrie. Pro Vertex:
  - `aPart` (float): 0 Kopf, 1 Mesosoma, 2 Gaster, 3 Bein, 4 Antenne
  - `aLimb` (float): −1 Körper, 0–5 Beine in der Reihenfolge L1, L2, L3, R1, R2, R3, 6–7 Antennen
  - `aPivot` (vec3): Gelenkpunkt der Gliedmaße (Coxa bzw. Antennenansatz), für den Körper `(0, 0, 0)`
  - `color` (vec3): Preset-Farbe des Teils
- Links = −z, rechts = +z (bei Vorwärts +x und oben +y).

## Dateien

Neu: `src/render/station3/antGeometry.js`.

## Fertig, wenn

- [ ] Dreiecke ≤ 800 (Zahl ins Ergebnis)
- [ ] Testansicht: eine Ameise groß, Attribute per Debug-Farbe sichtbar (`aLimb` als Farbe) → Screenshot
- [ ] Beine berühren `y = 0`, Körper schwebt nicht und steckt nicht im Boden

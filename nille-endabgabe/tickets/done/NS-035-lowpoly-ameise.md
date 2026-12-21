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

- [x] Dreiecke ≤ 800 (Zahl ins Ergebnis)
- [x] Testansicht: eine Ameise groß, Attribute per Debug-Farbe sichtbar (`aLimb` als Farbe) → Screenshot
- [x] Beine berühren `y = 0`, Körper schwebt nicht und steckt nicht im Boden

## Ergebnis

**Datei:** `src/render/station3/antGeometry.js`, exportiert `createAntGeometry()` und `LEG_LENGTH` (längster Abstand Coxa–Fuß, 0.43, für das Anheben in NS-036). Vorder- und Hinterfüße stehen bei x = ±0.38. In NS-036 habe ich sie weiter nach außen gesetzt, damit sich Mittel- und Hinterbein beim Schwenken nicht kreuzen.

- Kopf, Mesosoma, Petiolus und Gaster sind Ellipsoide mit den Polen auf der x-Achse. Dazu 6 Beine aus Femur und Tibia (Tibia und Tarsus in einem Zylinder bis `y = 0`) und 2 Antennen aus Schaft und Geißel. Mandibeln fehlen, wie im Ticket verlangt. Alles ist mit `mergeGeometries` zu einer indizierten Geometrie zusammengeführt.
- Proportionen sind aus `createAnt` übernommen, auf Länge 1 skaliert (Faktor ~1/3) und auf Vorwärts +x gedreht. Die Farben kommen aus `'Rote Waldameise'` (head, meso, gaster, leg). Die Antennen haben die Beinfarbe, der Petiolus die Mesosoma-Farbe und `aPart = 1`, weil `aPart` keinen eigenen Wert für ihn hat.
- Attribute: `position`, `normal`, `aPart`, `aLimb`, `aPivot`, `color`. Die UVs habe ich entfernt.

**Prüfung** mit einem Playwright-Skript im Scratchpad, das die Geometrie über den Vite-Server lädt.

- **620 Dreiecke**, 769 Vertices.
- Körper von x = −0.60 bis 0.38 (Länge 0.98), Antennenspitzen bis 0.64.
- Tiefster Punkt der Beine liegt bei y = −0.002 bis −0.003. Das ist der Rand der Zylinderkappe am schrägen Tibia-Ende, also Kontakt mit dem Boden.
- Der Körper ist unten bei y = 0.083, die Antennen bei y ≥ 0.25.
- Screenshot `tickets/img/NS-035-lowpoly-ameise.png`:
  - oben links Draufsicht in `aLimb`-Farben, +x zeigt nach oben. L1 rot, L2 gelb, L3 hellgrün liegen links (−z), R1–R3 grün, cyan, blau rechts, Antennen violett und magenta.
  - oben Mitte und rechts: Schrägansicht in `aLimb`-Farben und in Preset-Farben.
  - unten: Seitenansicht und Ansicht von vorn mit der Linie y = 0. Alle Füße stehen auf der Linie.

**Offen:** keine Punkte. Die Skalierung auf ~0.2 Einheiten kommt in NS-037.

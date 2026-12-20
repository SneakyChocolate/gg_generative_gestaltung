# NS-037 Ameisen auf dem Terrain, Gene sichtbar

Meilenstein: M4 · Kategorie: render-s3 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-031, NS-036

## Ziel

Die Agenten der s3-Sim stehen als Ameisen auf dem Relief, an die Neigung angepasst. Man sieht ihre Gene: Größe und Job.

## Kontext

Konzept: „Gene im Bild sichtbar machen, z. B. über Farbton und Größe. Dann sieht man die Selektion auch ohne Diagramm.“ Und: „Die Job-Farben aus dem Original werden in Station 3 zu Farbakzenten am Ameisenmodell (z. B. Gaster-Tönung). So bleibt sichtbar, dass es dieselben Wesen sind.“
Job-Farben: Porter `royalblue`, Vision Scout `green`, Speed Scout `palegreen`.

## Umsetzung

- Pro Agent und Frame: Position `(X_3 + x·S, heightAt, y·S)`, Basis aus Terrain-Normale und Heading (Formeln), `Matrix4.makeBasis(fwd, up, side)`, Skalierung `antLength · gSize`.
- Instanz-Attribut `aTint` (vec3): Job-Farbe. Im Shader nur auf `aPart == 2` (Gaster): `color = mix(color, aTint, 0.35)`.
- Tragende Porter: kleines Futterkrümel-Instanz-Mesh vor den Mandibeln.
- `antLength` so wählen, dass eine Ameise ~0.2 Einheiten lang ist (Startwert, mit Philipp im Bild abstimmen).
- `frustumCulled = false` oder Bounding-Sphere auf die Station setzen. Sonst verschwinden Instanzen am Rand.

## Formeln

- `up = normalAt(x, z)`
- `f = (cos h, 0, sin h)`, auf die Tangentialebene projiziert: `fwd = normalize(f − (f·up)·up)`
- `side = normalize(fwd × up)` (rechte Hand: zeigt nach +z, wenn fwd = +x und up = +y → prüfen und ggf. Reihenfolge tauschen, damit links = −z bleibt)

## Dateien

Geändert: `src/render/station3/crowd.js`, `src/render/station3/antMaterial.js`.

## Fertig, wenn

- [ ] Ameisen kippen an Hängen mit, keine Beine im Boden
- [ ] Jobs in der Übersicht unterscheidbar, aber dezent (Screenshot)
- [ ] 500 Ameisen, 1 Draw-Call, fps-Messung ins Ergebnis

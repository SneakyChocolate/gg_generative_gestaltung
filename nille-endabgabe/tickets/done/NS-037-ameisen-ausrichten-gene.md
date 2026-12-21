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

- [x] Ameisen kippen an Hängen mit, keine Beine im Boden
- [x] Jobs in der Übersicht unterscheidbar, aber dezent (Screenshot)
- [x] 500 Ameisen, 1 Draw-Call, fps-Messung ins Ergebnis

## Ergebnis

**Dateien**

- `src/render/station3/crowd.js`
  - Pro Agent wird `heightAt` an fünf Punkten abgefragt: Mitte und ±0.08 in x und z.
  - Daraus kommt die Normale (zentrale Differenzen) und daraus die Basis nach den Formeln: `side = fwd × up`. Nachgerechnet: Bei fwd = +x und up = +y zeigt `side` nach +z, also bleibt links = −z.
  - Die Matrix wird mit `makeBasis(fwd, up, side)` gebaut und mit `0.2 · gSize` skaliert, also mit derselben Länge wie die Gangphase.
  - Neue Instanz-Attribute `aTint` (Job-Farbe) und `aCarry` (`carrying`).
  - `terrain.js` hat inzwischen `normalAt`. `index.js` gibt der Masse aber nur `heightAt`, und beide Dateien gehören gerade zur parallelen Boden-Arbeit. Deshalb rechnet `crowd.js` die Normale selbst.
- `src/render/station3/antMaterial.js`
  - Gaster (`aPart == 2`): `vColor = mix(vColor, aTint, 0.35)` nach `color_vertex`.
  - Krümel (`aPart == 5`): Fällt auf einen Punkt zusammen, wenn `aCarry < 0.5`.
- `src/render/station3/antGeometry.js` (nicht im Ticket genannt)
  - Der Futterkrümel ist als Teil `aPart = 5` vor dem Kopf in die Ameisengeometrie eingebaut (Ellipsoid bei x = 0.45, Farbe `#d8cc8a`).
  - Ein eigenes Krümel-Instanz-Mesh, wie im Ticket vorgeschlagen, wäre ein zweiter Draw-Call. So bleibt die Masse bei einem.
  - Die Ameise hat jetzt 656 statt 620 Dreiecke. Ohne Last sind die 36 Krümel-Dreiecke entartet.

**Abweichung: Höhe.** Die Ameise steht nicht auf `heightAt(Mitte)`, sondern auf `max(Mitte, (vorn + hinten)/2, (links + rechts)/2)`. Dafür braucht es keine weiteren Abfragen. In Mulden halbiert das die Beine im Boden (Zahlen unten).

**Prüfung** mit Playwright-Skripten im Scratchpad (`ns037.mjs`, `ns037b.mjs`, `ns037fps.mjs`). Bild: `tickets/img/NS-037-ameisen-hang-jobs.png`.

- **Hang, numerisch.** s3, Seed 7, 900 Ticks, 917 Ameisen. Gemessen sind die sechs Fußpunkte jeder Instanzmatrix gegen `heightAt`, in Körperlängen.

  | | Median | p95 | Max |
  |---|---|---|---|
  | Neigung | 9° | 21° | 33° |
  | Fuß im Boden (tiefster Fuß pro Ameise) | 0.003 | 0.024 | 0.05 |
  | dasselbe nur mit Mittelhöhe | 0.012 | 0.057 | 0.10 |

  Körperpunkte (Gaster unten und hinten, Mesosoma, Kopf) liegen immer mindestens 0.06 Körperlängen über dem Boden.
- **Hang, Bild** (oben im Bild): Testameise am steilsten Punkt im Inneren (39°). Das Terrain ist an der Linie der nahen Füße abgeschnitten.
  - Links: Seitenansicht bergauf. Der Körper liegt parallel zum Hang, die Füße auf der Schnittkante.
  - Rechts: Ansicht von hinten quer zum Hang. Die Ameise ist seitlich gekippt, die Füße stehen auf beiden Seiten auf.
  - Der Krümel vor dem Kopf ist sichtbar.
- **Jobs** (unten im Bild, ca. 4 Einheiten Abstand): royalblue, green und palegreen sind klar zu unterscheiden.
  - Aus der Stationsentfernung (~14 Einheiten) sind die Ameisen nur ein paar Pixel groß. Blau und Grün sind dann als Tönung erkennbar, Hell- und Dunkelgrün nur noch schwach. Das ist dezent.
  - Aus der Nähe wirkt 0.35 kräftig, weil der Gaster fast schwarz ist und damit fast nur noch die Job-Farbe zeigt. Wer es zurückhaltender will, senkt `GASTER_TINT` in `antMaterial.js`.
- **Draw-Calls:** Eine Szene nur mit der Masse ergibt `renderer.info.render.calls = 1`. Station 3 hat 5 Calls mit der Masse und 4 ohne sie.
- **fps:** Chrome mit GPU (Apple M1 Max), 1920×1080, Pixel-Ratio 1.5, Station-3-Ansicht, ohne Vsync, je 8 s gemessen.
  - Mit 514 Ameisen: 499 fps, 2.0 ms pro Frame.
  - Ohne Masse: 982 fps, 1.0 ms pro Frame.
- **CPU:** `crowd.update` mit 1250 Ameisen kostet 1.0 ms pro Sim-Tick (Mittel aus 100 Ticks, SwiftShader-Chrome). Es läuft nur bei neuem Tick, also 30-mal pro Sekunde. Fast die ganze Zeit geht in die fünf `heightAt`-Aufrufe.
- Die volle App (`?seed=1`) läuft ohne Fehler in der Konsole.

**Offen**

- Wenn sich der Gaster-Tint (0.35) und die Krümelfarbe ändern sollen, mit Philipp im Bild abstimmen.
- `odometer` misst die 2D-Strecke. Am 30°-Hang ist der echte Weg ~15 % länger, dort rutschen die Füße leicht. Aus der Stationsentfernung sieht man das nicht.
- Sobald `index.js` frei ist, kann `crowd.js` die Normale über `normalAt` aus `terrain.js` holen. Die Schrittweite (0.08 statt 0.05) und die Höhenregel oben müssen dann gleich bleiben.
- Schatten (NS-043) brauchen ein `customDepthMaterial` mit demselben Patch, sonst wirft auch der versteckte Krümel einen Schatten.


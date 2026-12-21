# NS-031 Terrain: Höhenfunktion und Mesh

Meilenstein: M4 · Kategorie: render-s3 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-009

## Ziel

Station 3 steht auf einem Stück Erdboden mit natürlichem Relief, pro Seed anders. Eine Funktion `heightAt(x, z)` gibt jederzeit die Bodenhöhe, damit Ameisen und Objekte exakt aufsitzen.

## Kontext

Konzept: „Boden aus Erde, Terrain mit Höhenrelief, kein Papier, keine Leinwand.“ Maßstab ist der einer Ameise: Das Relief sind Krümel, Senken, kleine Hügel, keine Berge. Amplitude klein gegen die Fläche (30×30), aber groß gegen eine Ameise (~0.2 lang).
Noise-Funktionen liegen in `../../ha5/noise.js` (`fbm3`, `erodedFbm`, `noise2`). Mesh-Aufbau aus `heightAt` in `../../ha5/terrain.js` als Vorbild, ohne die Wasser-Teile (Caustics, Absorption).

## Umsetzung

- `src/render/station3/terrain.js`: `createHeightField(seed)` → `heightAt(x, z)` in lokalen Stationskoordinaten (`x, z ∈ [−15, 15]`).
- Domain Warping (Formel) für organische Formen, dazu eine fein aufgelöste Oktave für Krümel.
- Seed: Offset `(ox, oz)` aus dem Seed in den Noise-Eingang addieren.
- Mesh: `PlaneGeometry(30, 30, 256, 256)` → `rotateX(−π/2)` → `y = heightAt` → `computeVertexNormals()`. Ränder auf `y = −0.5` abfallen lassen (`smoothstep` auf den letzten 1.5 Einheiten), damit die Station als Insel liest.
- `normalAt(x, z)` per zentraler Differenz (Formel), wird von NS-037 gebraucht.

## Formeln

- Domain Warping nach Quilez: `q = (fbm(p), fbm(p + (5.2, 1.3)))`, `h = A · fbm(p + 4·q)`. Startwerte: `p = (x, z)·0.12`, `A = 0.8`.
- Krümel: `h += 0.04 · noise2(x·3.5, z·3.5)`.
- Normale: `n = normalize(−(h(x+e,z) − h(x−e,z))/(2e), 1, −(h(x,z+e) − h(x,z−e))/(2e))`, `e = 0.05`.

## Dateien

Neu: `src/render/station3/terrain.js`, `src/render/station3/noise.js` (Kopie aus ha5 mit Quellenangabe). Geändert: `src/main.js`.

## Fertig, wenn

- [x] Zwei Seeds → sichtbar verschiedenes Relief (zwei Screenshots)
- [x] Ein kleiner Würfel bei `heightAt(x, z)` sitzt an 10 Zufallspunkten exakt auf der Oberfläche
- [x] Mesh-Aufbau < 100 ms

## Quellen

- Inigo Quilez, *Domain Warping*: https://iquilezles.org/articles/warp/
- Inigo Quilez, *fBM*: https://iquilezles.org/articles/fbm/

## Ergebnis

**Dateien:** neu `src/render/station3/noise.js` (Teilkopie aus ha5: `smoothstep`, `mulberry32`, `noise2`, `noise3`, `fbm3`, `poissonDisk`), `src/render/station3/terrain.js`, `src/render/station3/index.js`. Geändert: `src/main.js` (Station 3 nutzt `station3.create(scene, sim, origin, seed)` statt Platzhalter-Fläche + `placeholder.js`; `STATION_SIZE` und der Import von `placeholder.js` fielen dadurch weg, die Datei selbst bleibt liegen).

**API:**
- `createHeightField(seed)` → `{ heightAt(x, z), normalAt(x, z, target?) }`. Beide in **lokalen Stationskoordinaten in Three-Einheiten**, `x, z ∈ [−15, 15]`, Ergebnis `y` relativ zum Stations-Ursprung. Aus Sim-Koordinaten: `heightAt(x·S, y·S)`.
- `createTerrainMesh(heightAt, material)` → `Mesh` (256² Segmente, `receiveShadow = true`).
- `station3/index.js`: `create(scene, sim, origin, seed)` → `{ update(alpha, time) }`. Der vierte Parameter `seed` ist neu, weil die Sim ihren Seed nicht speichert und der Renderer `sim.rng` nicht anfassen darf.
- Relief: Domain Warping nach Quilez mit 4-Oktaven-fBm aus `noise2`, um 0.5 zentriert, `p = (x, z)·0.12`, `A = 0.8`, Krümel `0.04·noise2(3.5·x, 3.5·z)`, Rand per `smoothstep` auf den letzten 1.5 Einheiten auf `y = −0.5`. Höhen ungefähr ±0.3.
- Die Platzhalter-Ameisen (Punkte) saßen auf `heightAt + 0.03`. Inzwischen hat die Crowd (NS-035/036/037) sie in `index.js` ersetzt. Ein vorläufiges Licht (Sonne `#ffd9a8`, 3, 20° Elevation + Hemisphere, Werte aus NS-043) hängt in `index.js`, damit man das Relief sieht. NS-043 ersetzt es.

**Geprüft** (Playwright-Skript im Scratchpad, SwiftShader, Module direkt vom Vite-Dev-Server geladen):
- Seeds 1 und 2 zeigen sichtbar anderes Relief: `img/NS-031-seeds-1-2.png`.
- 10 Würfel (0.15) an Zufallspunkten bei `heightAt(x, z)`: Raycast auf das Mesh weicht maximal 0.0017 ab (Mittel 0.0009), also unter 1 % einer Ameisenlänge. Nahaufnahmen zeigen die Unterkante auf dem Boden, ohne Schweben.
- Mesh-Aufbau (66 049 Vertices): 21–24 ms in 5 Läufen (< 100 ms).
- Hauptseite `?seed=1` lädt ohne Fehler, Station 3 erscheint als braune Insel.

**Offen:** Futter wird in Station 3 noch nicht gezeichnet (kein Ticket hier). Der Rand fällt über `max(|x|, |z|)` ab, an den Ecken entsteht deshalb eine diagonale Kante. Aus der Übersicht fällt das nicht auf.

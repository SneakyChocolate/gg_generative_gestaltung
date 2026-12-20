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

- [ ] Zwei Seeds → sichtbar verschiedenes Relief (zwei Screenshots)
- [ ] Ein kleiner Würfel bei `heightAt(x, z)` sitzt an 10 Zufallspunkten exakt auf der Oberfläche
- [ ] Mesh-Aufbau < 100 ms

## Quellen

- Inigo Quilez, *Domain Warping*: https://iquilezles.org/articles/warp/
- Inigo Quilez, *fBM*: https://iquilezles.org/articles/fbm/

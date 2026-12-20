# NS-032 Boden-Material: Erde

Meilenstein: M4 · Kategorie: look · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-031, NS-107

## Ziel

Der Boden liest auf den ersten Blick als feuchter Waldboden bzw. Erde, auch in der Nahaufnahme neben der Hero-Ameise.

## Kontext

Referenzen kommen aus dem Moodboard (NS-107). Falls Philipp eigene Makrofotos gemacht hat (NS-107), diese als Textur bevorzugen: Das ist „eigenes Ausgangsmaterial“, das die Aufgabe ausdrücklich will.
Wenige, gut gemachte Effekte (Dozenten-Feedback). Das Material soll ruhig sein, damit die Ameisen davor lesbar bleiben.

## Umsetzung

- `MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })`.
- Vertex-Farben aus Höhe und Neigung: Senken dunkler und feuchter (Humus `#2e2018`), Kuppen heller und trockener (`#6b5038`), steile Stellen etwas rötlicher (`#5a3826`). Dazu `±4 %` Rauschen pro Vertex gegen Banding.
- Detail-Normalmap prozedural (Canvas 512², Krümel als kleine Senken wie `cuticleNormalMap` in `../mockups/ant-model.js`), `wrapS/T = RepeatWrapping`, `repeat = 12`, `normalScale = 0.6`.
- Einen Shader-Hook vorbereiten (`onBeforeCompile`, `customProgramCacheKey`), in den NS-038 später die Spuren einbaut. Hier nur Uniform `uTrail` (Textur, Default schwarz) und das Mapping Weltposition → UV. Noch ohne sichtbare Wirkung.
- Falls Fotos: Albedo als `map` statt Vertex-Farben, Vertex-Farben nur noch als leichte Modulation.

## Formeln

Neigung: `slope = 1 − n.y`. Farbe: `mix(dry, wet, smoothstep(0.2, −0.4, h))`, dann `mix(·, red, smoothstep(0.15, 0.4, slope))`.

## Dateien

Geändert: `src/render/station3/terrain.js`. Neu: `src/render/station3/soilMaterial.js`.

## Fertig, wenn

- [ ] Screenshot aus Porträt-Distanz (Kamera 0.5 über dem Boden) und aus Übersicht
- [ ] Kein sichtbares Kachelmuster aus der Übersicht
- [ ] Philipp hat den Look abgenommen (im Ergebnis vermerken)

## Quellen

- three.js `onBeforeCompile`: https://threejs.org/docs/#api/en/materials/Material.onBeforeCompile

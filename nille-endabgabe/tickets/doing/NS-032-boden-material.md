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

- [x] Screenshot aus Porträt-Distanz (Kamera 0.5 über dem Boden) und aus Übersicht
- [x] Kein sichtbares Kachelmuster aus der Übersicht
- [ ] Philipp hat den Look abgenommen (im Ergebnis vermerken)

## Quellen

- three.js `onBeforeCompile`: https://threejs.org/docs/#api/en/materials/Material.onBeforeCompile

## Ergebnis

**Dateien:** neu `src/render/station3/soilMaterial.js`. Geändert: `src/render/station3/index.js` (Material + `paintSoil` am Terrain), `src/render/station3/scatter.js` (Nadeln laufen spitz zu, siehe unten). `terrain.js` blieb unverändert: Die Farblogik sitzt bei `paintSoil(geometry)` im Material-Modul, das Terrain-Mesh bleibt generisch.

**API:** `createSoilMaterial()` → `{ material, trail }`. `trail` ist das Uniform-Objekt `uTrail` (Default: schwarze 1×1-`DataTexture`). NS-038 setzt `trail.value`. Im Shader ist `vTrailUv = position.xz / 30 + 0.5` (lokale Stationskoordinaten, das Terrain liegt im Ursprung der Stationsgruppe). Im Fragment-Shader steht nach `roughnessmap_fragment` schon `float trail = texture2D(uTrail, vTrailUv).r;`, noch ohne Wirkung. `customProgramCacheKey = 'soil'`.

**Umsetzung:**
- Vertex-Farben nach der Formel im Ticket (`#6b5038` trocken, `#2e2018` Humus, `#5a3826` steil, ±4 % Jitter). Dazu, abweichend: Die Höhe im Feuchte-Term wird um `0.6·(noise2(0.2·x, 0.2·z) − 0.5)` verschoben. Bei Höhen von nur ±0.3 war der Boden sonst fast einfarbig („Schokoladenkuchen“). So entstehen feuchte, dunkle Flecken unabhängig vom Relief.
- Detail-Normalmap 512², `repeat = 12` (eine Kachel = 2.5 Einheiten), `normalScale = 0.6`, `anisotropy = 8`. **Abweichung:** Krümel sind erhabene, dicht gepackte Körner (30 000, Radius 0.8–3.2 px, also etwa 0.004–0.016 Einheiten bzw. 0.2–0.6 mm bei Ameise = 8 mm), keine Senken. Senken wie bei `cuticleNormalMap` sahen im Streiflicht aus wie eine Mondoberfläche.
- **Zusätzlich** eine graue Detail-Albedo (`map`) aus demselben Kornfeld: jedes Korn eine eigene Helligkeit (0.6–1), die Lücken dunkel (0.45). Ohne sie wirkte die Normalmap wie gleichförmige Orangenhaut. Das ist auch der Weg, auf dem später Fotos (NS-107) als `map` kommen.
- Nadeln laufen jetzt spitz zu (`radiusTop = 0.3·r`). Nah dran sahen sie sonst aus wie Holzdübel.

**Geprüft** (Playwright, SwiftShader, Seed 2, vorläufiges Licht aus NS-031, ohne Tone Mapping wie die Hauptseite; AgX getestet, kaum Unterschied):
- Porträt: Kamera 0.5 über dem Boden, mit einer Kapsel in Ameisengröße (0.2) als Maßstab. Übersicht aus 20/26. Beides in `img/NS-032-uebersicht-portraet.png`.
- Draufsicht auf die ganze Station (34 Einheiten Abstand): kein Kachelmuster zu sehen. Die Körner verschwinden im Mipmapping, sichtbar bleiben nur Relief, Feuchteflecken und Nadeln.
- Aufbau der ganzen Station 3 jetzt ca. 100 ms (die Kornkarten kosten ca. 45 ms, einmalig beim Start). Zur Laufzeit kommen nur zwei Texturzugriffe dazu.

**Abnahme:** Philipp hat den Look **noch nicht** abgenommen (Kästchen offen).

**Gegen die Fotos aus NS-107 prüfen, sobald sie da sind:**
- Bodenfarben `DRY #6b5038`, `WET #2e2018`, `RED #5a3826` (stammen aus dem Ticket, nicht aus Fotos)
- Stärke der Feuchteflecken (`MOISTURE = 0.6`, Frequenz 0.2)
- Korngröße und Kontrast (`DETAIL_REPEAT`, Radien, `GAP_SHADE 0.45`, `CRUMB_SHADE 0.6–1`, `normalScale 0.6`). Mit Fotos: Albedo als `map` statt der erzeugten Körner, Vertex-Farben nur noch als Modulation.
- Nadelfarben `#7a4a24`/`#a8743a` und Steinfarbe `#7a6a58` (NS-033)

**Offen:**
- Der Gesamteindruck hängt stark am Licht. Das vorläufige Licht (Sonne 3, 20°) macht den Boden in der Übersicht recht hell und sandig. NS-043 muss Licht und Exposure mit diesem Material zusammen abstimmen.
- Steine haben ohne Schatten keinen Bodenkontakt. Kommt mit NS-043.

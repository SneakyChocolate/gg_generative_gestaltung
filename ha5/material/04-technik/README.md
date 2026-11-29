# 04 – Technik

Sammlung technischer Ansätze für eine realistischere oder stimmungsvollere Unterwasserdarstellung. Jeder Abschnitt nennt die Grundlagen und einen Performance-Trick.

Übersicht:

| # | Technik | Zweck | Grundlage |
|---|---------|-------|-----------|
| 1 | [Volumetrische Lichtstreuung](#1-volumetrische-lichtstreuung) | Lichtstrahlen unter Wasser | Mitchell (2007), GPU Gems 3 |
| 2 | [Caustics](#2-caustics-lichtmuster) | Tanzende Lichtnetze auf Boden und Fischen | Stam (1996), Wallace (2011) |
| 3 | [Schwebeteilchen („Marine Snow“)](#3-schwebeteilchen-marine-snow) | Tiefenwirkung und Bewegungsgefühl | THREE.Points, ShaderMaterial |
| 4 | [Fischoberfläche (Material)](#4-fischoberfläche-material) | Glanz, Schillern, nasse Haut | MeshPhysicalMaterial, MatCap |
| 5 | [Post-Processing (Kinolook)](#5-post-processing-kinolook) | Bloom, Verzerrung, Vignette, Rim Light | three.js EffectComposer |

Alle verwendeten Quellen müssen im Quelltext genannt werden (siehe [01 – Aufgabe](../01-aufgabe.md)).

---

## 1. Volumetrische Lichtstreuung

- Quelle: [GPU Gems 3, Kapitel 13 – Volumetric Light Scattering as a Post-Process](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process), Kenny Mitchell (2007)

**Kernaussage:** Echte volumetrische Lichtstreuung im Wasser (Raymarching) ist sehr rechenintensiv. Mitchell zeigt einen günstigen Fake als 2D-Post-Processing-Pass: Die Lichtquellen werden schwarz-weiß gerendert und radial von der Lichtquelle weg verwischt.

## 2. Caustics (Lichtmuster)

Die tanzenden Lichtnetze unter Wasser machen sofort klar, dass man sich unter der Oberfläche befindet. Sie wirken auf den Meeresboden und auf die Fische.

- Quelle A: Jos Stam (1996), *Random Caustics: Natural Textures and Turbulent Water* – [caustics-stam-1996.pdf](caustics-stam-1996.pdf)
- Quelle B: Evan Wallace (2011), *Rendering Realtime Caustics in WebGL* – [caustics-wallace-2011.pdf](caustics-wallace-2011.pdf)

**Performance-Trick: Voronoi-Textur (Dual-Layer)**

- Echte Lichtbrechung (Photon Mapping) ist für WebGL zu teuer.
- Ein Voronoi-Noise (Cellular Noise) im Fragment-Shader sieht den Wasserkreiseln sehr ähnlich.
- Das Muster wird über World-Space-Koordinaten (`vWorldPosition.xz`) auf den Meeresboden projiziert und von oben auf die Rücken der Fische.

## 3. Schwebeteilchen („Marine Snow“)

In dunklem Wasser schweben immer Plankton, Staub und kleine Bläschen. Sie vermitteln das Gefühl für Geschwindigkeit und Raumtiefe.

- Technik: `THREE.Points` mit einem eigenen `ShaderMaterial`.

**Performance-Trick:**

- **Wrap-Around im Vertex-Shader:** 2.000 bis 5.000 Partikel in einer unsichtbaren Box um die Kamera. Die Position wird im Vertex-Shader mit einer Modulo-Funktion berechnet (`mod(position + time * speed, boxSize)`). Die Partikel bleiben so immer im Sichtfeld, ohne CPU-Updates oder Neuspawnen.
- **Bokeh-Fake (Tiefenunschärfe):** Im Fragment-Shader werden weiche Kreise gezeichnet (`smoothstep` auf `gl_PointCoord`). Partikel nah an der Kamera werden größer und transparenter, das simuliert unscharfe Partikel vor der Linse.

## 4. Fischoberfläche (Material)

Fische haben unter Wasser eine schleimige, nasse Haut und reflektierende Schuppen, die je nach Blickwinkel silbrig-blau oder perlmuttartig schillern.

Quelle: [three.js – MeshPhysicalMaterial](https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial) (Dokumentation)

**Option A: `MeshPhysicalMaterial` (realistisch)**

- `iridescence: 1.0` und `iridescenceIOR: 1.3`: regenbogenartiger Perlmuttglanz bei flachem Lichteinfall.
- `clearcoat: 1.0` und `clearcoatRoughness: 0.1`: nasse, glänzende Schleimschicht über der Fischfarbe.
- `roughness: 0.2` und `metalness: 0.6`: silbrig-reflektierend.
- **Umgebung nicht vergessen:** Glänzende Materialien reflektieren nur, wenn es eine Umgebung gibt. Dunkle, bläuliche HDRI-Map (z. B. von Poly Haven) als `scene.environment` setzen, nicht als `scene.background`, damit der Hintergrund dunkel bleibt.
- **Normal Map für Schuppen:** Kachelbare Schuppen-Normal-Map (`normalMap`). Das Licht bricht sich in vielen kleinen Schuppen, ohne dass das Modell viele Polygone braucht.

**Option B: `MeshMatcapMaterial` (performant)**

- Bei 1.000+ Fischen, wenn `MeshPhysicalMaterial` zu viel Leistung kostet.
- Ein MatCap ist ein einzelnes Kugelbild, in dem Licht und Glanz bereits eingebacken sind. Kostet fast nichts, braucht keine Lichtquellen und keine Environment-Map.
- Mit einem silbrig-blau schillernden MatCap-Bild wirkt jeder Fisch so, als würde er komplexes Licht reflektieren.

## 5. Post-Processing (Kinolook)

Umsetzung über den `EffectComposer` (three.js Addons) oder die schnellere Community-Library `pmndrs/postprocessing`, die mehrere Effekte in einem Shader-Pass bündelt. Die Pässe werden hintereinander geschaltet.

Reihenfolge:

1. **RenderPass:** rendert die 3D-Szene.
2. **UnrealBloomPass (Glühen):** macht helle Glanzpunkte auf Schuppen und die Lichtstrahlen von oben weich und leuchtend. Für düstere Szenen `threshold` hoch wählen (z. B. `0.85`), damit nur die stärksten Glanzlichter glühen und das Bild nicht verwaschen wird. Gilt auch für biolumineszente Punkte.
3. **Unterwasser-Verzerrung (eigener ShaderPass):** UV-Koordinaten minimal mit einer langsamen Sinuswelle verschieben, z. B. `uv.x += sin(uv.y * 10.0 + time) * 0.002`. Wirkt wie der Blick durch leicht bewegtes Wasser.
4. **Vignette und Color Grading (VignetteShader):** Bildränder abdunkeln und Farben leicht ins Kühl-Grünliche bzw. Blaue ziehen. Verstärkt die Tiefsee-Stimmung.
5. **OutputPass:** am Ende der Kette, sorgt für Tone-Mapping (z. B. `ACESFilmicToneMapping`) und korrekte Farbausgabe.

**Rim Light (Kantenlicht):**

- Dunkle Fische verschmelzen im dunklen Hintergrund. Filme nutzen deshalb Kantenlicht.
- Über `onBeforeCompile` (oder im eigenen Shader) an den Silhouetten ein schwaches, kaltes Türkisblau addieren, dort wo die Flächennormale fast 90° zur Blickrichtung steht: `1.0 - dot(normal, viewDir)`.
- Die Fisch-Silhouetten heben sich so auch im Schatten vom Nebel ab.

Hinweis: Das Projekt nutzt `three@0.160.0`. Die Addons (EffectComposer, UnrealBloomPass, OutputPass, VignetteShader) müssen in genau dieser Version aus `three/addons/` geladen werden.

# 05 – Tickets (Effekte)

Arbeitspakete für die Unterwasser-Effekte. Grundlage: [03 – Ideen & Notizen](03-ideen-notizen.md) und [04 – Technik](04-technik/README.md).

Für jedes Ticket gilt zusätzlich:

- Quelle steht als Kommentar im Quelltext (Pflicht laut [Aufgabe](01-aufgabe.md)).
- Szene läuft danach weiter flüssig (Richtwert: 60 fps mit voller Fischanzahl).

## Übersicht

| # | Ticket | Hängt ab von | Aufwand |
|---|--------|--------------|---------|
| T01 | Tiefsee-Grundstimmung | – | S |
| T02 | Post-Processing-Gerüst | T01 | S |
| T03 | Fischmaterial (MeshPhysicalMaterial) | T01 | M |
| T04 | MatCap-Fallback | T03 | S |
| T05 | Rim Light | T03 | M |
| T06 | Caustics | T01 | L |
| T07 | Marine Snow | T01 | M |
| T08 | Lichtstrahlen (God Rays) | T02 | L |
| T09 | Bloom und Biolumineszenz | T02, T03 | M |
| T10 | Unterwasser-Verzerrung und Vignette | T02 | S |

Empfohlene Reihenfolge: T01 → T02 → T03 → T09 → T10 → T07 → T06 → T05 → T08 → T04.
Begründung: erst Stimmung und Pipeline, dann die billigen Effekte mit viel Wirkung, die teuren (Caustics, God Rays) zum Schluss.

---

## T01 – Tiefsee-Grundstimmung

**Ziel:** Szene wirkt dunkel und tief statt hellblau.

- `WATER_COLOR` dunkler (Richtung `#02121c`), `FogExp2`-Dichte anpassen.
- `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `outputColorSpace = SRGBColorSpace`.
- Licht: `HemisphereLight` schwächer, `DirectionalLight` von oben als „Sonne durch die Oberfläche“.
- Sandboden dunkler, Referenzwürfel entfernen.

**Fertig, wenn:** Fische in 30+ Einheiten Entfernung im Nebel verschwinden, Nähe klar lesbar.

## T02 – Post-Processing-Gerüst

**Ziel:** `EffectComposer` als Basis für T08–T10.

- `RenderPass` + `OutputPass` aus `three/addons/postprocessing/`.
- Prüfen, dass alle Addons in `three@0.160.0` vorhanden sind (`UnrealBloomPass`, `ShaderPass`, `VignetteShader`, `OutputPass`).
- Resize-Handler für Composer ergänzen.
- Toggle per Taste (z. B. `P`), um Vorher/Nachher zu vergleichen.

**Fertig, wenn:** Bild mit Composer identisch zum Bild ohne Composer, Toggle funktioniert.

## T03 – Fischmaterial (MeshPhysicalMaterial)

**Ziel:** Fische glänzen nass und schillern perlmuttartig ([Technik 4A](04-technik/README.md#4-fischoberfläche-material)).

- Parameter: `iridescence 1.0`, `iridescenceIOR 1.3`, `clearcoat 1.0`, `clearcoatRoughness 0.1`, `roughness 0.2`, `metalness 0.6`.
- Dunkle, bläuliche HDRI (Poly Haven) als `scene.environment` laden, **nicht** als `background`.
- Optional: kachelbare Schuppen-Normal-Map.
- Läuft auf dem bestehenden `InstancedMesh` der Fische.

**Fertig, wenn:** Schillern beim Drehen der Fische sichtbar, Hintergrund bleibt dunkel. HDRI- und Normal-Map-Quelle im Code genannt.

## T04 – MatCap-Fallback

**Ziel:** Günstige Alternative zu T03 bei vielen Fischen ([Technik 4B](04-technik/README.md#4-fischoberfläche-material)).

- `MeshMatcapMaterial` mit silbrig-blauem MatCap-Bild.
- Umschalten per Taste, fps beider Varianten vergleichen und notieren.

**Fertig, wenn:** Messwerte für beide Materialien dokumentiert, Entscheidung für Abgabe getroffen.

## T05 – Rim Light

**Ziel:** Dunkle Fische heben sich durch Kantenlicht vom Nebel ab.

- Fresnel-Term `pow(1.0 - dot(normal, viewDir), k)` in den Fischshader einfügen (`onBeforeCompile` am Material aus T03/T04).
- Farbe kühl (cyan), Stärke als Konstante.

**Fertig, wenn:** Silhouetten auch vor dunklem Hintergrund klar erkennbar.

## T06 – Caustics

**Ziel:** Tanzende Lichtnetze auf Boden und Fischrücken ([Technik 2](04-technik/README.md#2-caustics-lichtmuster)).

- Voronoi-Noise (Cellular Noise) im Fragment-Shader, zwei Ebenen mit unterschiedlicher Geschwindigkeit überlagert.
- Projektion über `vWorldPosition.xz`, nur auf nach oben zeigende Flächen (`normal.y > 0`).
- Erst auf dem Boden, dann per `onBeforeCompile` auf die Fische.
- Quellen: Stam (1996), Wallace (2011).

**Fertig, wenn:** Muster bewegt sich weich, keine sichtbare Kachelung, Fische zeigen das Muster auf dem Rücken.

## T07 – Marine Snow

**Ziel:** Schwebeteilchen für Tiefe und Bewegungsgefühl ([Technik 3](04-technik/README.md#3-schwebeteilchen-marine-snow)).

- `THREE.Points` mit 2.000–5.000 Partikeln und eigenem `ShaderMaterial`.
- Wrap-Around im Vertex-Shader: `mod(position + time * speed, boxSize)` um die Kamera, kein CPU-Update.
- Bokeh-Fake: weiche Kreise via `smoothstep` auf `gl_PointCoord`, nahe Partikel größer und transparenter.

**Fertig, wenn:** Partikel füllen beim Herumfliegen immer den Raum, keine Pop-ins.

## T08 – Lichtstrahlen (God Rays)

**Ziel:** Lichtstrahlen von der Wasseroberfläche ([Technik 1](04-technik/README.md#1-volumetrische-lichtstreuung)).

- Occlusion-Pass: Lichtquelle hell, alles andere schwarz, in halber Auflösung rendern.
- Radialer Blur von der Lichtposition in Bildkoordinaten (Mitchell 2007, GPU Gems 3 Kap. 13).
- Additiv über das Bild legen (eigener `ShaderPass`).
- Fallback, falls zu teuer: transparente Lichtkegel-Meshes mit additivem Blending.

**Fertig, wenn:** Fische werfen sichtbare Lücken in die Strahlen, fps-Verlust gemessen.

## T09 – Bloom und Biolumineszenz

**Ziel:** Glanzlichter glühen, Raubfische leuchten und sind dadurch klar unterscheidbar (Aufgabe: grafische Unterscheidung, [Idee 3.3](03-ideen-notizen.md)).

- `UnrealBloomPass` mit hohem `threshold` (~0.85), damit nur Spitzenlichter glühen.
- Raubfisch: `emissive`-Farbe (z. B. rot/orange), Friedfische: höchstens schwache Leuchtpunkte.
- Optional: Leuchten pulsiert schneller, wenn der Raubfisch jagt.

**Fertig, wenn:** Raubfisch auf den ersten Blick erkennbar, Bild nicht verwaschen.

## T10 – Unterwasser-Verzerrung und Vignette

**Ziel:** Blick wirkt wie durch bewegtes Wasser, Ränder dunkel ([Technik 5](04-technik/README.md#5-post-processing-kinolook)).

- Eigener `ShaderPass`: `uv.x += sin(uv.y * 10.0 + time) * 0.002`.
- `VignetteShader` plus leichter Farbstich ins Blau-Grüne.
- Reihenfolge im Composer: Render → Bloom → Verzerrung → Vignette → Output.

**Fertig, wenn:** Verzerrung nur unterschwellig wahrnehmbar, keine Übelkeit beim Kamerafliegen.

---

## Nicht eingeplant (bewusst)

- Mehrere Ebenen / Videos als Ebenen ([Idee 3.1, 3.2](03-ideen-notizen.md)): erst, wenn T01–T10 stehen.
- Octree für Nachbarschaftssuche: Simulationsthema, kein Effekt.

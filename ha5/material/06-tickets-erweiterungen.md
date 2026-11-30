# 06 – Tickets (Erweiterungen aus der Recherche)

Arbeitspakete für die Effekte aus [03 – Ideen & Notizen, Abschnitt 3.6](03-ideen-notizen.md#36-weitere-ideen-aus-der-recherche). Die Tickets T01–T10 stehen in [05 – Tickets](05-tickets.md) und gelten weiter. Diese Datei ergänzt sie als **T11–T16**.

Jedes Ticket enthält: Zweck, Funktionsweise, Formeln (falls vorhanden), Anbindung an den bestehenden Code und Abnahmekriterien.

Für jedes Ticket gilt zusätzlich:

- Quelle steht als Kommentar im Quelltext (Pflicht laut [Aufgabe](01-aufgabe.md)).
- Alle Parameter liegen als benannte Konstanten oben in der Datei und sind über das Debug-Panel ([debug.js](../debug.js)) einstellbar.
- Jeder Effekt hat einen Schalter, damit Vorher/Nachher verglichen werden kann.
- Szene bleibt bei voller Fischanzahl flüssig (Richtwert: 60 fps).

---

## Übersicht

| # | Ticket | Stand im Code | Hängt ab von | Aufwand |
|---|--------|---------------|--------------|---------|
| T11 | Tiefenabsorption (Beer-Lambert) | neu | T01 | S |
| T12 | Wasseroberfläche von unten (Snell's Window) | Oberflächenebene existiert in [godrays.js](../godrays.js) nur als Lichtquelle | T02, T11 | M |
| T13 | Caustics auf den Fischen (Up-Test korrigieren) | Fischteil in [caustics.js](../caustics.js) vorhanden, Up-Test noch im View-Space | T06, T03 | S |
| T14 | Banking (Kurvenneigung der Fische) | neu, reine Render-Seite (JS) | – | S |
| T16 | Curl-Noise-Strömung für Pflanzen und Marine Snow | Wind-Sinus in [plants.js](../plants.js) und Snow in [main.js](../main.js) vorhanden | T07 | M |

Empfohlene Reihenfolge: T11 → T12 → T14 → T13 → T16 → T15.
Begründung: T11 legt die gemeinsame Farbgebung fest, auf der alle anderen aufbauen. T14 ist unabhängig und billig. T15 kommt zuletzt, weil er den Wasm-Build und die Simulation anfasst.

---

## Integrationsvertrag: damit alles zusammen aussieht

Die Effekte stammen aus verschiedenen Quellen und werden auf verschiedene Materialien angewendet. Ohne feste Regeln entstehen Farbsprünge, doppelt gezählter Nebel oder Effekte, die sich gegenseitig überdecken. Diese Regeln gelten für **alle** Tickets T11–T16:

1. **Ein Uniform-Modul für Wasserwerte.** Eine Datei (Vorschlag `water-uniforms.js`) exportiert `waterUniforms` mit `uTime`, `uAbsorb` (Vektor `sigma`, siehe T11), `uSurfaceY` und `uWaterColor`. Das folgt dem bestehenden Muster `fishUniforms`, `plantUniforms`, `causticUniforms`. Jeder Shader liest Werte nur daraus.
2. **Ein GLSL-Chunk für Farbabsorption.** Die Funktion `absorb(color, dist, worldY)` aus T11 liegt an einer Stelle und wird von Fisch-, Boden-, Pflanzen- und Partikel-Material eingebunden. Dann haben gleich weit entfernte Objekte überall dieselbe Farbe.
3. **Feste Reihenfolge in den Shadern:** Basisfarbe → Caustics → Absorption → Rim Light → Nebel. Der Nebel (`fog_fragment`) kommt immer zuletzt. Neue Hooks werden wie `addRimLight` in [zig-demo.js](../zig-demo.js) als Kette gebaut (`const previous = material.onBeforeCompile`), nicht als Ersatz.
4. **Eine Einheit:** Szenen-Einheiten. Tankradius ca. 30, Fischlänge 0.6 (siehe [fish.js](../fish.js)). Alle Distanzen und Sigma-Werte beziehen sich darauf.
5. **Keine Doppelzählung von Dunkelheit:** Nebeldichte (`FogExp2`, aktuell 0.015) und Absorption werden gemeinsam eingestellt. T11 entscheidet die Aufteilung.
6. **Ein Schalter pro Effekt** (Taste oder Debug-Panel), damit jeder Effekt einzeln bewertet werden kann.
7. **Abnahme nur mit Vorher/Nachher-Screenshot** aus derselben Kameraposition.

---

## T11 – Tiefenabsorption (Beer-Lambert)

**Ziel:** Licht wird im Wasser farbabhängig geschluckt. Rot verschwindet zuerst, Blau bleibt am längsten. Ferne Fische werden tiefblau, nahe Fische behalten Farbe.

**Quelle:** Jensen & Christensen (1998), Preetham et al. (1999); Notiz [3.6.1](03-ideen-notizen.md#36-weitere-ideen-aus-der-recherche).

**Funktionsweise:** Der Nebel `FogExp2` blendet alle Kanäle gleich stark zur Wasserfarbe. Das Beer-Lambert-Gesetz beschreibt die Transmission pro Kanal getrennt.

**Formel:**

```
T(d)      = exp(-sigma * d)        // pro Farbkanal, d = Distanz Kamera -> Fragment
sigma     = vec3(sigmaR, sigmaG, sigmaB)
color    *= mix(vec3(1.0), T, uAbsorbStrength)
```

Startwerte: `sigma = vec3(0.15, 0.04, 0.015)` (aus dem Paper-Zitat). Der Wert muss aber zur Szene passen, sonst ist bei d = 60 alles schwarz. Kalibrierung als Abnahmeziel:

- Rot bei d = 20 auf ca. 5 % der Helligkeit: `sigmaR = -ln(0.05) / 20 ≈ 0.15`.
- Blau bei d = 60 auf ca. 50 %: `sigmaB = -ln(0.5) / 60 ≈ 0.0116`, Richtwert 0.012–0.015.
- Grün liegt dazwischen, `sigmaG ≈ 0.04`.

**Zusätzlich:** Tiefenabhängigkeit über die Wassertiefe `worldY`. Oberhalb von `uSurfaceY` wird nichts gedämpft. Vorschlag: `depthFactor = smoothstep(uSurfaceY, uSurfaceY - 40.0, worldY)`, multipliziert mit `sigma`, damit die Tiefe die Farbe zusätzlich verschiebt.

**Anbindung:**
- `absorb()` als GLSL-Chunk, eingebunden in Boden ([seabed.js](../seabed.js)), Fische ([zig-demo.js](../zig-demo.js)) und Pflanzen ([plants.js](../plants.js)).
- `WATER_COLOR` in [main.js](../main.js) bleibt für den Nebel. Die Absorption tönt nur, sie ersetzt den Nebel nicht.

**Fertig, wenn:**
- Nahe Fische zeigen Eigenfarbe, Fische bei d ≈ 60 sind tiefblau.
- Boden und Fische bei gleicher Distanz haben dieselbe Tönung (Test: Screenshot mit zwei Objekten gleicher Distanz).
- Kein Schwarz-Abriss bei Distanz 0–40.

---

## T12 – Wasseroberfläche von unten (Snell's Window)

**Ziel:** Blickt man von unten nach oben, sieht man einen hellen Kreis mit Himmelslicht direkt über sich. Außerhalb davon spiegelt die Oberfläche die dunkle Tiefe.

**Quelle:** Tessendorf (2001/2004), Snell's Law und Fresnel-Schlick nach Schlick (1994); Notiz [3.6.2](03-ideen-notizen.md#36-weitere-ideen-aus-der-recherche).

**Funktionsweise:** Lichtbrechung an der Grenze Wasser (n₁ = 1.33) → Luft (n₂ = 1.0). Ab dem Grenzwinkel tritt Totalreflexion auf. Die Oberfläche wird dann nicht mehr durchlässig, sondern spiegelt.

**Formeln:**

```
θc   = asin(1.0 / 1.33)                    // Grenzwinkel ≈ 48.75°
F0   = ((1.33 - 1.0) / (1.33 + 1.0))²      // ≈ 0.020
F    = F0 + (1.0 - F0) * (1.0 - cosθ)^5    // Schlick, cosθ = dot(toEye, n)
cone = 1.0 - smoothstep(θc - 0.05, θc, θ)  // innen = Durchblick, außen = Reflexion
color = mix(reflectDeep, skyColor * transmit, cone)
```

`toEye = normalize(cameraPosition - vWorldPos)`, `n` = Oberflächennormale mit Normal-Map-Störung. Die Normal-Map wird mit `uTime` animiert, damit der Kreis wabert.

**Anbindung:**
- Die Ebene existiert schon in [godrays.js](../godrays.js) (`surfaceShader`, Zeile ca. 110), dort nur als Lichtquelle für den Occlusion-Pass. Ticket: eine **zweite** Instanz mit dem neuen Shader in die Hauptszene setzen, damit die God Rays unverändert bleiben.
- Plane bei `uSurfaceY` (Tank-Oberseite), groß genug, dass der Grenzwinkel im Sichtfeld liegt (ca. 300×300 wie bereits vorhanden).
- Oberseite der Plane nur von unten sichtbar (`side: THREE.FrontSide` prüfen).

**Fertig, wenn:**
- Blick senkrecht nach oben zeigt hellen Kreis, Rand weich (kein Aliasing-Ring).
- Blick flach zur Seite zeigt dunkle Spiegelung der Tiefe.
- Kamera oberhalb der Oberfläche (Außenansicht) zeigt keine Artefakte.

---

## T13 – Caustics auf den Fischen (Up-Test korrigieren)

**Ziel:** Jeder Fisch zeigt Caustics auf dem Rücken, wenn er durch einen Lichtstrahl schwimmt. Bisher nur für den Boden voll funktional.

**Quelle:** Sun et al. (2008), Shah et al. (2007); Notiz [3.6.3](03-ideen-notizen.md#36-weitere-ideen-aus-der-recherche). Zusätzlich bestehend: [T06](05-tickets.md#t06--caustics), Stam (1996), Wallace (2011).

**Funktionsweise:** Das Caustic-Muster wird über die Weltposition projiziert. Auf Fischen wird es nur auf den nach oben zeigenden Flächen addiert.

**Formeln:**

```
up       = smoothstep(0.2, 0.7, worldNormal.y)   // 1 = Rücken, 0 = Bauch
caustic  = causticPattern(vWorldPos.xz * scale + warp)
emissive += caustic * up * uCausticStrength * lightTint   // Fisch: 0.8
```

**Bekannter Fehler im Code:** Der Up-Test in [caustics.js](../caustics.js) nutzt das View-Space-Normal (`vec4(normal, 0) * viewMatrix`). Das liefert in der Kamera nicht die Weltrichtung. Fische mit anderer Blickrichtung bekommen dadurch falsche Flecken. Ticket: auf die Welt-Normale umstellen (`vWorldNormal` im Vertex-Shader übergeben).

**Zusätzlich:** Das Muster ist auf Fischen zu grob (Zellgröße 3–4.5 Einheiten bei ca. 0.7 Einheiten Fischbreite). Die Skala für Fische separat setzen, Zielzellgröße ca. 0.6–1.0 Einheiten.

**Anbindung:** Hook über `addCaustics` in [caustics.js](../caustics.js), bereits in [zig-demo.js](../zig-demo.js) eingebunden. Reihenfolge laut Integrationsvertrag: vor der Absorption.

**Fertig, wenn:**
- Muster liegt nur auf den oberen Flächen, nicht auf dem Bauch.
- Fischdrehung ändert den Fleck nicht unnatürlich (Test: Fisch um die eigene Achse drehen).
- Feinere Skala ist sichtbar, aber nicht unruhig.

---

## T14 – Banking (Kurvenneigung der Fische)

**Ziel:** Fische legen sich beim Abbiegen in die Kurve. Das wirkt deutlich lebendiger.

**Quelle:** Tu & Terzopoulos (1994), Artificial Fishes; Notiz [3.6.4](03-ideen-notizen.md#36-weitere-ideen-aus-der-recherche).

**Funktionsweise:** Die Simulation liefert pro Fisch Position und Richtung im Render-Buffer (Layout in [zig-demo.js](../zig-demo.js), Zeile ca. 129: `data[b..b+2]` Position, `data[b+3..b+5]` Richtung). Aus der Richtungsänderung zwischen zwei Frames wird die Drehrate berechnet. Die Neigung folgt der Drehrate und wird geglättet.

**Formeln:**

```
dPrev, dNow   = Richtung im letzten und aktuellen Frame (pro Fisch-id)
omega         = angle(dPrev, dNow) / dt * sign(cross(dPrev, dNow).y)  // rad/s, Vorzeichen = Kurvenrichtung
rollTarget    = clamp(-omega * K, -ROLL_MAX, ROLL_MAX)   // K = 0.25, ROLL_MAX = 0.5 rad (≈ 29°)
roll         += (rollTarget - roll) * (1.0 - exp(-dt * 6.0))   // frame-unabhängige Glättung
```

Anwendung auf die Orientierung: `q = setFromUnitVectors(FORWARD, dir)`, danach `q *= setFromAxisAngle(Z, roll)`. Die Rotation erfolgt um die eigene Längsachse.

**Anbindung:**
- Reine JavaScript-Änderung in [zig-demo.js](../zig-demo.js). Kein Eingriff in die Simulation.
- Zustand pro Fisch in einem `Float32Array` indiziert über `ids[i]` (nicht über `i`, weil sich die Reihenfolge ändert).
- Räuber mit kleinerem `ROLL_MAX` oder gar keinem Banking, damit sie nicht wie Beute wirken (Entscheidung im Ticket festhalten).

**Fertig, wenn:**
- Scharfe Kurve zeigt sichtbare Neigung, Geradeausschwimmen zeigt keine.
- Keine Sprünge (Glättung), keine Flackern bei Richtungswechsel nahe 180°.
- Keine Verschlechterung der fps (Messung vorher/nachher).

---

## T16 – Curl-Noise-Strömung für Pflanzen und Marine Snow

**Ziel:** Kelp, Seegras und Schwebeteilchen treiben in derselben unsichtbaren Strömung.

**Quelle:** Stam (1999), Stable Fluids; Notiz [3.6.5](03-ideen-notizen.md#36-weitere-ideen-aus-der-recherche). Die GLSL-Noise-Funktion (Simplex) braucht einen eigenen Quellenhinweis im Code.

**Funktionsweise:** Curl-Noise erzeugt aus einem Skalarfeld ψ ein Vektorfeld, dessen Divergenz null ist. Partikel sammeln sich deshalb nicht in Klumpen, sondern fließen gleichmäßig.

**Formeln (2D, x-z-Ebene):**

```
psi(x, z, t) = snoise(vec3(x * s, z * s, t * speed))
vx =  dpsi/dz  ≈ (psi(x, z + e) - psi(x, z - e)) / (2e)
vz = -dpsi/dx  ≈ -(psi(x + e, z) - psi(x - e, z)) / (2e)
flow = vec3(vx, 0, vz) * strength

// Richtwerte: s = 0.05, speed = 0.1, e = 0.01, strength = 1.5
```

Partikel: `pos = mod(base + flow * k + time * speed, boxSize)` (flow als Verschiebung vor dem Wrap-Around aus T07). Pflanzen: Auslenkung im Vertex-Shader `offset += flow * stiffness * vT`, damit die Spitze stärker schwingt als der Fuß.

**Anbindung:**
- Wind in [plants.js](../plants.js) ist heute eine Sinusfunktion. T16 ersetzt sie durch das Curl-Feld oder mischt beide (`mix(sine, curl, uFlowStrength)`).
- Marine Snow in [main.js](../main.js) (`snow`-Points, Zeile ca. 143–150) bekommt dieselbe Funktion. Die Funktion wird als gemeinsamer GLSL-Chunk aus dem Integrationsvertrag gebaut.
- Keine CPU-Updates für Partikel, die Berechnung bleibt im Vertex-Shader.

**Fertig, wenn:**
- Pflanzen und Partikel bewegen sich im selben Rhythmus, sichtbar bei Blick auf ein Pflanzenfeld und Schnee gleichzeitig.
- Partikel verteilen sich gleichmäßig (kein Klumpen am Rand der Box).
- Keine Lücken oder Pop-ins am Rand der Wrap-Box.

---

## Nicht eingeplant (bewusst)

- Zusätzliche Mehrschicht-Parallaxe ([Idee 3.1](03-ideen-notizen.md), Kamera-Ebenen): nach T16.
- Echte FFT-Wellen (Tessendorf) für die Oberfläche: zu teuer, T12 nutzt bewusst nur Normal-Map und Fresnel.
- Octree für die Fischnachbarschaft: Simulationsthema, nicht Teil dieser Tickets.

---

## Umsetzung: Entscheidungen und Abweichungen

Gemeinsamer Code liegt in [water.js](../water.js): `waterUniforms`, `absorbChunk` (`absorb()`, `waterAbsorb()`), `flowChunk` (`snoise()`, `waterFlow()`), `addAbsorption()` und `createSnellSurface()`. Schalter: Tasten 1–5 (siehe Hilfe, Taste H). Parameter: Debug-Panel (Taste O).

- **T11:** Ticket-Kalibrierung (Rot bei d = 20 auf 5 %) war in der Szene zu stark: Die Kamera steht meist 15–30 Einheiten entfernt, nahe Fische verloren ihre Farbe. Standard jetzt `sigma = (0.06, 0.018, 0.013)`, einstellbar (σ_B ursprünglich 0.006, siehe Abschnitt Licht von oben). Die Tiefe zählt über die **mittlere Höhe des Sichtstrahls** (Kamera und Fragment). Sonst wäre die Oberfläche selbst (y = 75) ungedämpft. Formel: `1 - smoothstep(uSurfaceY - range, uSurfaceY, y)`, weil `smoothstep` mit `edge0 > edge1` in GLSL undefiniert ist. Nebel bleibt bei 0.015. Seit der Stimmigkeits-Runde (siehe unten) werden auch Vent-Glühen, Blasen und ferne Fische gedämpft.
- **T12:** Die Oberfläche steht in der `hidden`-Liste des God-Rays-Passes. Sonst verdeckt sie im Occlusion-Pass die Lichtebene auf gleicher Höhe. Nebenbei behoben: [godrays.js](../godrays.js) hat versteckte Objekte danach immer auf `visible = true` gesetzt. Dadurch funktionierten auch Snow-Toggles im Perf-Panel nicht.
- **T13:** Der vermutete Fehler existiert nicht. `vec4(normal, 0.0) * viewMatrix` ist `transpose(R) * n`, also schon die Weltnormale. Geändert wurde nur die Skala: Fische nutzen `causticScale = 4.5`, der Boden bleibt bei 1. `addCaustics` hängt sich jetzt wie alle anderen Hooks in die Kette.
- **T14:** Zustand pro **Slot**, nicht pro id. Die Slots in `sim.zig` sind fest. Die ids wachsen bei jedem Respawn (`next_id`), ein Array über die id wäre unbegrenzt. Bei neuer id im Slot wird der Zustand zurückgesetzt. Räuber: `ROLL_MAX = 0.15` statt 0.5, damit sie träge wirken.
- **T16:** Die Curl-Ableitung wird im Noise-Raum gerechnet, damit `uFlowStrength` unabhängig von der Skala ist. Pflanzen ersetzen nur den Sinus-Schwung durch das Feld. Grundneigung und Flattern bleiben. Snow: Die Verschiebung wird zum Rand der Wrap-Box ausgeblendet, sonst gäbe es Pop-ins beim doppelten Wrap.

## Stimmigkeit: Effekte aufeinander abgestimmt (30.11.2026)

- **Eine Oberfläche, eine Sonne.** `caustic()` liegt als `causticChunk` in [caustics.js](../caustics.js) und speist Boden-Caustics, God-Ray-Lichtebene (gröber skaliert, `BEAM_SCALE`) und Snell's Window. Die Sonnenrichtung `causticSunDir` kommt aus `sun.position`. Die Boden-Caustics werden entlang dieser Richtung auf die Oberfläche projiziert (`causticSurfacePoint`), der Up-Test nimmt `dot(n, sunDir)` statt `n.y`.
- **God Rays folgen der Sonne**, nicht mehr der Blickrichtung. Steht die Sonne hinter der Kamera, laufen die Strahlen zum Gegenpunkt zusammen (anticrepuscular, Stärke 0.6). Der Lichtpunkt wird auf Radius 1.2 um die Bildmitte begrenzt. Die Lichtebene wandert mit der Kamera mit.
- **Occluder statt `overrideMaterial`.** Kelp, Seegras und Fische haben eigene schwarze Materialien (`userData.occluder`) mit Strömung bzw. Wedeln. Die Silhouetten im God-Ray-Pass bewegen sich jetzt mit. Schatten werden alle 3 Frames neu berechnet (`SHADOW_INTERVAL`), damit der Kelp-Schatten mitschwingt.
- **Absorption mit Streulicht.** `absorb()` liefert `color * T + uWaterColor * (1 - T)`. Ferne Objekte laufen damit in dieselbe Farbe wie Fog und Hintergrund, statt erst schwarz zu werden. Der grüne `tint` im Wasser-Pass ist entfallen, die Farbe kommt nur noch aus Absorption und Fog.
- **Environment.** Statt des Landhimmel-HDRIs (Kloppenheim) erzeugt `PMREMGenerator.fromScene` eine Unterwasser-Umgebung: hell zur Oberfläche, Wasserfarbe am Horizont, dunkel nach unten. Abweichung von T03; die HDR-Datei in `assets/` wird nicht mehr geladen.
- **Überall gleich behandelt.** Vent-Glühen bekommt Fog und Absorption. Blasen bekommen Absorption und die Curl-Noise-Strömung (wächst mit der Steighöhe, `BUBBLE_FLOW`). Ferne Fische nutzen `addAbsorption` statt per Hand getönter Instanzfarben. Pflanzen bekommen schwache Caustics (`wrap = 1`, weil die Blätter senkrecht stehen). Das Rim Light wird mit `waterTransmission()` gedämpft.
- **Kleinkram.** `SURFACE_Y = 75` direkt. Wasser-Wobble aus zwei Richtungen statt eines horizontalen Sinus. Pfad-Export (E) nur bei offenem Debug-Panel.
- **Bewusst nicht:** GTAO sieht die Fische ohne Wedeln. Betrifft nur den Schwanz, nicht eigens geprüft.

## Licht von oben: Fenster, Strahlen, Farben (30.11.2026)

- **Snell's Window – Fresnel korrigiert.** Vorher Schlick mit dem Winkel auf der Wasserseite: Bei 48° nur 2,4 % Reflexion, das Fenster blieb bis zum Rand voll hell und wurde dann per `cone` in 2,9° abgeschnitten. Jetzt Schlick mit dem Winkel auf der Luftseite (`cosT`), oberhalb des Grenzwinkels Totalreflexion. Die Reflexion steigt ab ~40° stetig (45°: 14 %, 47,8°: 40 %, 48,5°: 64 %), das Fenster dunkelt zum Rand ab. `cone`/`EDGE` entfallen. Der unruhige Rand kommt von den Wellen und bleibt: Bewegtes Wasser bricht die Kante in echt genauso auf.
- **Licht von der Oberfläche über die volle Wassersäule.** Fenster und God-Ray-Quelle nutzen `pathTransmission(dist)` ohne Tiefenfaktor. Bei 91 Einheiten bleiben (0,5 %, 20 %, 31 %) statt (15 %, 57 %, 83 %). Das ersetzt auch den Abfall `exp(-(0.008 d)²)` der Strahlen. `rayColor` ist jetzt weiß, die Farbe kommt aus der Absorption.
- **σ_B an die Wasserfarbe gekoppelt.** Das Streulicht muss die Farbe haben, die nach der Absorption übrig bleibt. 0x0e2a36 hat G/B ≈ 0,63; mit σ_B = 0,013 ist exp(-σ·90) bei G/B = 0,64. Mit 0,006 (Hochsee) waren Strahlen und Fenster königsblau, Fog und Hintergrund petrol.


## God Rays entrauschen (30.11.2026)

- **Ursache.** Strahlen- und Occlusion-Puffer liefen auf 1/4 Auflösung und wurden bilinear hochskaliert, daher blockig. Der Startversatz pro Pixel (`fract(sin(...))`-Hash) wurde nie gefiltert und blieb als Korn und Streifen sichtbar.
- **Änderung.** Puffer auf 1/2 Auflösung. Startversatz per Interleaved Gradient Noise (Jimenez 2014) statt Hash. Danach separabler Gauß auf dem Strahlenpuffer (horizontal in `blurTarget`, vertikal zurück): 9 Taps je Richtung (`BLUR_RADIUS = 4`), `BLUR_SIGMA = 2` Texel, also ~4 Bildschirmpixel. Die Schäfte sind 30–80 Pixel breit und bleiben einzeln erkennbar. Die Gewichte sind normiert, die Helligkeit bleibt gleich (mittlere Luminanz ±0,3 %).
- **Messung.** Korn (MAD des Hochpasses in reinen Strahlenbereichen) 0,78–0,86 → 0,27–0,28. Mit σ = 1 (5 Taps) nur 0,35–0,37, verworfen. 60 fps vorher und nachher (vsync).

## Kantenglättung im Postprocessing (30.11.2026)

- **Ursache.** `antialias: true` wirkt nur auf den Default-Framebuffer. Mit Postprocessing (Standard, P schaltet aus) rendert die Szene in die Render Targets des `EffectComposer`, die kein MSAA haben. Seegras, Kelp-Ränder und Flossen flimmern und zerfallen in Pixeltreppen.
- **Änderung.** Der Composer bekommt ein eigenes `WebGLRenderTarget` mit `samples: MSAA_SAMPLES` (4, HalfFloat wie der Standard). Der Composer klont es für den zweiten Ping-Pong-Puffer, also haben beide MSAA. Das muss so sein, weil der `RenderPass` je nach Anzahl der Swaps (und damit je nach aktivierten Passes) mal in rt1 und mal in rt2 schreibt. Das Target wird in CSS-Pixeln angelegt, danach folgt `composer.setSize()`: Der Composer übernimmt die Target-Größe als Breite und multipliziert selbst noch einmal mit der Pixel Ratio.
- **Pixel Ratio 2.** MSAA kostet dort 60 → 47 fps (mit 2 Samples 57) und bringt bei halb so großen Pixeln wenig. Deshalb gilt `samples = 0` ab Pixel Ratio 2.
- **Messung.** Bei Pixel Ratio 1 sind die Halmkanten sichtbar glatt, 60 fps vorher und nachher (vsync). Resize und Konsole fehlerfrei.

## Caustics mit der Tiefe weicher (30.11.2026)

- **Ursache.** Der Boden liegt ~90 Einheiten unter der Oberfläche, zeigte aber dasselbe scharfe Voronoi-Netz wie direkt darunter. In echt sind Caustics nur wenige Meter unter welligem Wasser scharf. Tiefer verschmieren die Brennlinien (endliche Sonnenscheibe, Streuung), der Kontrast fällt. Die mittlere Helligkeit bleibt, weil Caustics Licht nur umverteilen. Deshalb weicher und flacher, nicht dunkler.
- **Änderung.** `causticAt(xz, depth)` in [caustics.js](../caustics.js), nur im `addCaustics`-Hook mit `depth = max(causticSurfaceY - y, 0)`. `caustic(xz)` = `causticAt(xz, 0)` bleibt für God Rays und Snell's Window unverändert.
  - `soft = 1 - exp(-depth / CAUSTIC_SOFT_DEPTH)`
  - Kantenbreite `width = mix(CAUSTIC_EDGE, CAUSTIC_EDGE_DEEP, soft)` statt fest 0.4
  - `c *= CAUSTIC_EDGE / width`: Der Mittelwert des Musters wächst fast linear mit der Breite (simuliert: 0.41 bei 0.4, 0.62 bei 0.6, 1.0 bei 1.0), so bleibt der Lichtfluss gleich.
  - `mix(c, CAUSTIC_MEAN, soft * CAUSTIC_FLATTEN)` senkt den Kontrast zusätzlich.
- **Konstanten.** `CAUSTIC_EDGE = 0.4`, `CAUSTIC_EDGE_DEEP = 0.65`, `CAUSTIC_SOFT_DEPTH = 60`, `CAUSTIC_FLATTEN = 0.25`, `CAUSTIC_MEAN = 0.41`. Standardabweichung des Musters (simuliert): 0.44 an der Oberfläche, 0.35 bei 30, 0.31 bei 60, 0.28 bei 90 Einheiten. Der Mittelwert bleibt bei 0.41. `exp(-depth * 0.015)` bleibt unverändert, weil der Mittelwert erhalten ist.
- **Verworfen.** `EDGE_DEEP = 1.0`, `SOFT_DEPTH = 45`, `FLATTEN = 0.5`: Das Netz zerfällt am Boden zu Flecken. `0.75 / 60 / 0.35` war noch zu verwaschen.
- **Messung** (mittlere Luminanz 0–255 im Bodenausschnitt, vorher → nachher). Blick von oben 43,99 → 44,20, nah am Boden 62,95 → 63,33, Standardansicht 39,06 → 39,19. Std im Ausschnitt 7,04 → 5,81 bzw. 10,14 → 8,77. Blick zur Sonne (Oberfläche, God Rays) 72,77 → 72,75, sichtbar unverändert. Fische und Pflanzen lesen sich weiter. Nachher 60 fps (vsync, keine zusätzliche Voronoi-Auswertung), Konsole fehlerfrei.

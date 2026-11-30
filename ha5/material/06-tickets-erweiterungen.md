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

- **T11:** Ticket-Kalibrierung (Rot bei d = 20 auf 5 %) war in der Szene zu stark: Die Kamera steht meist 15–30 Einheiten entfernt, nahe Fische verloren ihre Farbe. Standard jetzt `sigma = (0.06, 0.018, 0.006)`, einstellbar. Die Tiefe zählt über die **mittlere Höhe des Sichtstrahls** (Kamera und Fragment). Sonst wäre die Oberfläche selbst (y = 75) ungedämpft. Formel: `1 - smoothstep(uSurfaceY - range, uSurfaceY, y)`, weil `smoothstep` mit `edge0 > edge1` in GLSL undefiniert ist. Nebel bleibt bei 0.015. Nicht gedämpft: Vent-Glühen, Blasen und ferne Fische (schon per Hand Richtung Wasserfarbe getönt).
- **T12:** Die Oberfläche steht in der `hidden`-Liste des God-Rays-Passes. Sonst verdeckt sie im Occlusion-Pass die Lichtebene auf gleicher Höhe. Nebenbei behoben: [godrays.js](../godrays.js) hat versteckte Objekte danach immer auf `visible = true` gesetzt. Dadurch funktionierten auch Snow-Toggles im Perf-Panel nicht.
- **T13:** Der vermutete Fehler existiert nicht. `vec4(normal, 0.0) * viewMatrix` ist `transpose(R) * n`, also schon die Weltnormale. Geändert wurde nur die Skala: Fische nutzen `causticScale = 4.5`, der Boden bleibt bei 1. `addCaustics` hängt sich jetzt wie alle anderen Hooks in die Kette.
- **T14:** Zustand pro **Slot**, nicht pro id. Die Slots in `sim.zig` sind fest. Die ids wachsen bei jedem Respawn (`next_id`), ein Array über die id wäre unbegrenzt. Bei neuer id im Slot wird der Zustand zurückgesetzt. Räuber: `ROLL_MAX = 0.15` statt 0.5, damit sie träge wirken.
- **T16:** Die Curl-Ableitung wird im Noise-Raum gerechnet, damit `uFlowStrength` unabhängig von der Skala ist. Pflanzen ersetzen nur den Sinus-Schwung durch das Feld. Grundneigung und Flattern bleiben. Snow: Die Verschiebung wird zum Rand der Wrap-Box ausgeblendet, sonst gäbe es Pop-ins beim doppelten Wrap.

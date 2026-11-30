# 03 – Ideen & Notizen

Sammlung eigener Ideen für die gestalterische Umsetzung. Bezug: [01 – Aufgabe](01-aufgabe.md), Bewertungspunkt „eigenständige, gestalterische Idee“.

## Ideen

### 3.1 Mehrere Ebenen (Multilayer)

Die Szene wird in Ebenen aufgeteilt, die sich unterschiedlich schnell bewegen. Das erzeugt Tiefe.

- **Kamerabewegung** oder **Hintergrundbewegung**: Der Hintergrund bewegt sich langsamer als die Fische im Vordergrund.

### 3.2 Videos als Ebenen

- Alpha-gemappte Videos (Transparenz über Alphakanal) als zusätzliche Ebenen.
- In der Abgabe Teile mit Videos kombinieren, um mehr Bewegung in die Szene zu bringen.

### 3.3 Leuchtende Fische

- Die Fische müssen nicht realistisch aussehen. Sie können leuchten oder anderweitig stilisiert sein.
- Passt zur Darstellung in der Tiefsee (siehe [Technik](04-technik/README.md), Abschnitt Schwebeteilchen).

### 3.4 Glänzende Fischoberfläche und Kinolook

Ziel: Die Fische sollen glänzen und schillern (iridescent), und das Bild soll durch Post-Processing eine düstere, filmreife Stimmung bekommen.

- **Material:** Fischhaut als schleimige, nasse Oberfläche mit reflektierenden, perlmuttartigen Schuppen. Umsetzung mit `MeshPhysicalMaterial` (Details in [Technik, Abschnitt 4](04-technik/README.md#4-fischoberfläche-material)).
- **Post-Processing:** Mehrere Pässe hintereinander, z. B. Bloom, Unterwasser-Verzerrung, Vignette und Tone-Mapping (Details in [Technik, Abschnitt 5](04-technik/README.md#5-post-processing-kinolook)).
- **Rim Light:** Kantenlicht, damit dunkle Fische im düsteren Nebel nicht verschwinden (Details in [Technik, Abschnitt 5](04-technik/README.md#5-post-processing-kinolook)).
- **Performance-Alternative:** Bei sehr vielen Fischen `MeshMatcapMaterial` statt `MeshPhysicalMaterial` nutzen.

### 3.5 Inspiration

- Robert Hodgin als gestalterische Referenz: [02 – Inspiration: Robert Hodgin](02-robert-hodgin.md).

### 3.6 Weitere Ideen aus der Recherche

#### 1. Realistische Lichtabsorption & Tiefe (Beer-Lambert-Gesetz)

Das Paper: Henrik Wann Jensen & Per H. Christensen (1998) – „Efficient Simulation of Light Transport in Scenes with Participating Media using Photon Maps“ (SIGGRAPH '98) sowie Preetham et al. (1999) – „A Practical Analytic Model for Daylight“ (SIGGRAPH '99).

Was dahintersteckt: Wasser schluckt Licht nicht gleichmäßig wie normaler Nebel. Rotes Licht wird schon nach wenigen Metern komplett absorbiert, dann Gelb und Grün – übrig bleibt nur tiefes Blau/Violett.

Der Three.js-Trick (Depth-Based Color Absorption): Statt nur einen einfarbigen `THREE.FogExp2` zu nutzen, kann man im Fragment-Shader von Boden, Fischen und Umgebung die Distanz zur Kamera (`depth`) und die Wassertiefe (`worldPos.y`) nutzen, um die RGB-Kanäle unterschiedlich stark abzudunkeln:

```glsl
// Rot verschwindet extrem schnell, Blau bleibt am längsten erhalten
vec3 absorption = exp(-distanceToCamera * vec3(0.15, 0.04, 0.015));
color *= absorption;
```

Dadurch wirken nahe Fische noch leicht farbig/silbrig, während weiter entfernte Fische realistisch ins düstere Tiefseeblau verblassen.

#### 2. Dynamische Wasseroberfläche von unten („Snell's Window“)

Das Paper: Jerry Tessendorf (2001/2004) – „Simulating Ocean Water“ (SIGGRAPH Course Notes).

Was dahintersteckt: Tessendorfs FFT-Wellenmodell ist der Industriestandard in Hollywood (z. B. Titanic, Avatar) für realistische Ozeanwellen. Wenn man von unten nach oben zur Wasseroberfläche schaut, entsteht durch Totalreflexion das sogenannte Snell's Window: ein heller, kreisförmiger Bereich direkt über der Kamera, durch den man den Himmel sieht, während alles außerhalb dieses Winkels dunkel reflektiert wird.

Der Three.js-Trick: Man braucht keine komplexe FFT-Berechnung. Einfach eine große `PlaneGeometry` weit über den Fischen als Wasseroberfläche platzieren und im Fragment-Shader einen Fresnel-Term (`dot(viewDir, normal)`) kombiniert mit einer bewegten Normal-Map nutzen:

- Blickt man steil nach oben, scheint helles, verzerrtes Licht durch.
- Blickt man flach zur Seite nach oben, wird die Oberfläche dunkel und spiegelt die Tiefe.

Das erzeugt sofort das Gefühl, wirklich „eingeschlossen“ unter Wasser zu sein.

#### 3. Screen-Space Caustics (Lichtbrechung auf komplexen Objekten)

Die Paper: Xin Sun et al. (2008) – „Interactive Relighting of Dynamic Refractive Objects“ (SIGGRAPH '08) und Musawir A. Shah et al. (2007) – „Caustics Mapping: An Image-Space Technique for Real-Time Caustics“.

Was dahintersteckt: Statt Millionen Lichtstrahlen (Photonen) durch das Wasser zu schießen, berechnen diese Paper die Lichtbündelung im Screen-Space / Image-Space über die Oberflächennormalen der Wellen.

Der Three.js-Trick (Triplanar / World-Space Projection): Damit nicht nur der Boden, sondern jeder einzelne Fisch im Schwarm beim Durchschwimmen eines Lichtstrahls von tanzenden Caustics getroffen wird, werden die Caustics im `onBeforeCompile`-Hook des Fisch-Materials anhand von `vWorldPosition` und der Oberflächennormale berechnet (`vWorldNormal.y > 0.0`, damit nur die Oberseite der Fische beleuchtet wird). Schwimmt ein Fisch durch einen God-Ray, leuchtet sein Rücken kurz auf.

#### 4. Lebendige Fisch-Bewegung & Ausweichverhalten (Hydrodynamik)

Das Paper: Xiaoyuan Tu & Demetri Terzopoulos (1994) – „Artificial Fishes: Physics, Locomotion, Perception, Behavior“ (SIGGRAPH '94).

Was dahintersteckt: Eines der bekanntesten SIGGRAPH-Paper zum Thema Fische. Im Gegensatz zu Reynolds' Boids (die nur wie Punkte im Raum fliegen) beschreibt dieses Paper, wie Fische durch Muskelkontraktionen Vortrieb erzeugen, sich in die Kurve legen (Banking/Roll) und auf Hindernisse oder Fressfeinde (z. B. den Mauszeiger) reagieren.

Der Three.js-Trick (Banking & Mouse-Predator):

- **Banking:** Die Drehgeschwindigkeit (Änderung des Richtungsvektors) jedes Fisches berechnen und ihn um seine eigene Längsachse (roll) neigen, wenn er eine scharfe Kurve schwimmt. Das lässt den Schwarm sofort deutlich organischer wirken.
- **Interaktiver Räuber:** Dem Mauszeiger im 3D-Raum (über einen Raycaster) eine unsichtbare Abstoßungskraft im Boids-Algorithmus geben. Bewegt man die Maus durch den Schwarm, teilen sich die Fische blitzschnell und schwimmen panisch auseinander.

#### 5. Unterwasser-Pflanzen / Seegras im Strömungsfeld

Das Paper: Jos Stam (1999) – „Stable Fluids“ (SIGGRAPH '99).

Was dahintersteckt: Stam zeigt, wie man Flüssigkeitsströmungen extrem stabil und schnell auf einem Gitter berechnet.

Der Three.js-Trick (Curl-Noise Strömung): Auf dem dunklen Meeresboden lassen sich Kelp-Pflanzen oder Korallen per `InstancedMesh` verteilen und im Vertex-Shader mit Curl-Noise (einem wirbelfreien Vektorfeld, das echte Wasserströmungen imitiert) sanft im Takt der Meeresströmung wiegen. Dieselbe Strömungsfunktion kann auch auf die Schwebeteilchen („Marine Snow“) angewendet werden, sodass Partikel und Pflanzen sichtbar in derselben unsichtbaren Strömung treiben.

## Technische Stichworte

- **Space Partitioning mit Octree** (im Original-Notizzettel als „oktriev“ notiert): Räumliche Unterteilung, um die Nachbarschaftssuche der Fische zu beschleunigen. Relevant, sobald viele Fische simuliert werden.

## Verweise

- Techniken für Licht, Caustics und Schwebeteilchen: [04 – Technik](04-technik/README.md)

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

## Technische Stichworte

- **Space Partitioning mit Octree** (im Original-Notizzettel als „oktriev“ notiert): Räumliche Unterteilung, um die Nachbarschaftssuche der Fische zu beschleunigen. Relevant, sobald viele Fische simuliert werden.

## Verweise

- Techniken für Licht, Caustics und Schwebeteilchen: [04 – Technik](04-technik/README.md)

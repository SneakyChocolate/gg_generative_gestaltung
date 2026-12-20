# NS-041 Kamera-Director: Fahrt mit Haltepunkten

Meilenstein: M5 · Kategorie: director · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-009

## Ziel

Eine feste, ruhige Kamerafahrt durch alle Stationen mit Haltepunkten. Die Keyframes werden im Debug-Modus mit der Maus gesetzt und als JSON gespeichert, nicht im Code getippt.

## Kontext

`../../ha5/camera-path.js` kann das fast: Checkpoints aus der aktuellen Kamerapose speichern (`add()`), localStorage, Catmull-Rom für die Position, Slerp für die Orientierung, Export als `camera-path.json`. Es fehlen Haltezeiten und Metadaten pro Keyframe.
Dramaturgie (Konzept): Übersicht → Station 1 (Plane + Diagramme) → Station 2 → Station 3 Porträt der Hero-Ameise → Zurückziehen auf die Gruppe → hoch, alle drei von oben → Blende → neuer Seed. Die Skizze `../demo.html` hat eine erste Version (`keys`).
Regel: ruhige Kamera, wenn viel passiert. Bewegte Kamera, wenn wenig passiert.

## Umsetzung

- `camera-path.js` nach `src/director/camera.js` kopieren und erweitern. Keyframe:
  `{ position, quaternion, travel, hold, station, subtitle, focus, dof }`
  - `focus`: `'hero'`, `'s1'`, `'s2'`, `'s3'` oder Punkt → Ziel für Tiefenunschärfe (NS-044)
  - `dof`: 0–1, Blende auf/zu
- Zeitachse: pro Keyframe erst `travel`, dann `hold`. Während `travel` läuft `u` von `i` nach `i+1` mit `smoothstep`-Easing. So hält die Kamera an jedem Keyframe weich an.
- Position: `CatmullRomCurve3(points, false, 'centripetal').getPoint(u / (n − 1))`. `getPoint` parametrisiert nach Index, also landet `u = i` genau auf Punkt i. Orientierung: `quaternion.slerpQuaternions`.
- Porträt-Keyframe mit `focus: 'hero'`: Position relativ zum Hero statt absolut (Offset im Hero-Raum), weil der Hero läuft. Vorbild `../../ha5/follow-cam.js`.
- Debug-Tasten: `D` Orbit an/aus, `C` Keyframe aus aktueller Pose hinzufügen, `1–9` springen, `P` Pause, `E` JSON in die Zwischenablage. JSON liegt in `src/director/path.json` und ist die Quelle im Build.

## Dateien

Neu: `src/director/camera.js`, `src/director/path.json`. Geändert: `src/main.js`.

## Fertig, wenn

- [ ] Ganze Fahrt läuft endlos ohne Ruck an den Übergängen
- [ ] Porträt folgt dem laufenden Hero ruhig (kein Zittern, Glättung per exponentiellem Lerp)
- [ ] Video der kompletten Fahrt (`tools/record.mjs`)

## Quellen

- Centripetal Catmull-Rom: Yuksel, Schaefer, Keyser 2011, *Parameterization and applications of Catmull-Rom curves*, CAD 43(7)

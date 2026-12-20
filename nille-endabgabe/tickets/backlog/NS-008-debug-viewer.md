# NS-008 Debug-Viewer mit Reglern

Meilenstein: M1 · Kategorie: infra · Priorität: P1 · Größe: S · Bearbeiter: agent · Abhängig von: NS-006

## Ziel

Eine schlichte 2D-Ansicht einer Sim mit Reglern für alle Parameter, um Regeln und Balancing schnell zu sehen, ohne die ganze 3D-Szene.

## Kontext

Kein Teil der Abgabe. Werkzeug für die ganze Projektzeit: Jede Regeländerung wird hier zuerst angeschaut.

## Umsetzung

- `debug.html` (zweiter Vite-Einstieg) + `src/debug.js`.
- Canvas 2D, 800×800. Feld als `ImageData`: blau, weiß, grün additiv auf dunklem Grund. Agenten als 2-px-Punkte in Job-Farbe. Nest und Pallets als Kreise.
- `lil-gui` aus `three/addons/libs/lil-gui.module.min.js`: Station wählen (s1/s2/s3), Seed, Tempo (1×/4×/16× = `stepMany`), Pause, alle Zahlen aus `PARAMS[station]` als Regler. Reglerwerte live ins `params`-Objekt.
- Zeile oben: Tag, Population, Vorrat, ms pro Tick.
- Taste `R`: Reset mit neuem Seed. `?seed=` wie in NS-002.
- Regler-Stand als JSON in die Zwischenablage (Button „Params kopieren“), damit gute Werte in `params.js` landen.

## Dateien

Neu: `debug.html`, `src/debug.js`. Geändert: `vite.config.js` (zweiter Einstieg nur im Dev, nicht im Build).

## Fertig, wenn

- [ ] `http://localhost:5173/debug.html` zeigt s2, Straßen bilden sich
- [ ] Regler für `tau`, `SA`, `SO`, `DRUNK_K` wirken sofort
- [ ] Screenshot nach 60 s ins Ergebnis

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

- [x] `http://localhost:5173/debug.html` zeigt s2, Straßen bilden sich
- [x] Regler für `tau`, `SA`, `SO`, `DRUNK_K` wirken sofort
- [x] Screenshot nach 60 s ins Ergebnis

## Ergebnis

Dateien:

- neu `debug.html`: Infozeile und Canvas 800×800.
- neu `src/debug.js`: Feld als `ImageData` (256×256, hochskaliert, blau/weiß/grün additiv, Verstärkung 4), Pallets als grüne Punkte (leer: grau), Nest als Kreis, Agenten als 2-px-Punkte in Job-Farbe. lil-gui mit Station, Seed, Tempo 1×/4×/16×, Pause, „Params kopieren“ und einem Ordner mit allen Zahlen (und dem Schalter `scoutsCarry`) aus den Station-Params, verschachtelte Werte (`tau`, `weights`, `genes`) als Unterordner. Der Viewer arbeitet auf `structuredClone(PARAMS[station])`, damit Regler nicht über die geteilten Arrays in andere Stationen durchschlagen. Stationswechsel baut Sim und Regler neu auf.
- neu `tickets/img/NS-008-60s.png`: Screenshot nach 60 s.

Öffnen: `npm run dev`, dann `http://localhost:5173/debug.html` (optional `?seed=1`). Taste `R` = Reset mit neuem Seed. Echtzeit-Takt wie in `main.js` (Akkumulator, max. 4 Schritte pro Frame), Tempo multipliziert die Schritte über `stepMany`.

Geprüft (Playwright mit System-Chrome, `?seed=1`):

- Aufnahme 70 s mit `tools/record.mjs`, Kontaktbogen angesehen: nach ~17 s weiße Straßen vom Nest zu mehreren Pallets, ab ~30 s ein verzweigtes blau-weißes Netz. Keine Konsolenfehler.
- Nach 60 s: `Population 500, Vorrat 102, ~1,2 ms/Tick`. Der Vorrat ist derselbe wie im Headless-Lauf aus NS-006.

![Debug-Viewer nach 60 s](../img/NS-008-60s.png)

- Regler, jeweils per lil-gui-Eingabe gesetzt, Canvas vorher/nachher verglichen (Mittel und Streuung der Helligkeit):
  - `tau` alle auf 0,2: nach 1 s ist das Feld weg (Mittel 29,3 → 17,7, Streuung 26,3 → 8,8).
  - `SA` = 0: innerhalb von 5 s gerade, kurze Spuren statt Schleifen (Streuung 23,6 → 20,2).
  - `SO` = 0: Spuren zerfallen in kurze Stücke (Streuung 18,3 → 15,9).
  - `DRUNK_K` = 1,4: stark geknickte, kurze Spuren (sichtbar nach 5 s).
- „Params kopieren“: JSON aus der Zwischenablage hat alle 20 Schlüssel (`SA 0.5`, `tau [4, 4, 8]`).
- Stationswechsel s1: Population 50. Nach `SA = 1.234` in s2, Wechsel zu s1 und zurück steht `SA` wieder auf 0,5, die Params leaken also nicht.
- `R` mit Fokus auf dem Canvas: Seed 1 → 2497780561, `t` springt auf 0.
- `npx vite build`: `dist/` enthält nur `index.html`, ohne lil-gui und ohne Viewer.

Abweichungen / offen:

- `vite.config.js` nicht geändert. Vite liefert `debug.html` im Dev-Server ohnehin aus, und der Build nimmt standardmäßig nur `index.html`. Ein zweiter Einstieg in der Config hätte den Viewer erst in den Build geholt.
- „Tag“ zeigt `–`, bis NS-012 `sim.clock.day` liefert. Daneben steht die Sim-Zeit in Sekunden.
- Regler-Bereich ist pauschal `0 … max(4 × Startwert, 1)`, ganze Zahlen ab 10 in Einerschritten. `capacity`, `worldSize`, `fieldN` und `startCount` wirken erst nach einem Reset (Seed ändern oder `R`).
- `R` wirkt nicht, solange ein lil-gui-Eingabefeld (oder das Station-Dropdown) den Fokus hat.
- Agenten sind als 2-px-Punkte in Royalblau auf blauen Straßen schwer zu sehen. Für Balancing reicht es, sonst später eine hellere Farbe für den Viewer.

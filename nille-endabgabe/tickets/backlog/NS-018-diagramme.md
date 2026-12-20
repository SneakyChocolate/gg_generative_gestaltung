# NS-018 Diagramm-Panels für Station 1

Meilenstein: M2 · Kategorie: render-s1 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-015, NS-017

## Ziel

Drei Liniendiagramme stehen hinter Station 1 und wachsen live mit den Tagen der s1-Sim.

## Kontext

Die Diagramme gab es 2022 schon (Konzept, Station 1). Stil: schlichte Liniendiagramme. Mit jedem Tag kommt ein Punkt dazu, die x-Achse staucht sich, sodass immer die ganze Breite genutzt wird. Den alten Code nicht nachbauen, nur Stil und Verhalten.

1. Population über die Zeit
2. Tote pro Tag vs. Geburten pro Tag
3. Durchschnitt der Gene über die Zeit (welche Eigenschaften sterben aus, welche werden vererbt)
Platzierung wie in `../demo.html` (`chartPanel`): drei Panels 12×7.5 in einer Reihe hinter der Fläche, `y = 6`.

## Umsetzung

- `charts.js`: `createChart(title, series)` → Canvas 512×320 → Plane, `MeshBasicMaterial({ toneMapped: false })`.
- Neu zeichnen nur, wenn `stats.population.length` sich ändert (einmal pro Tag), nicht jeden Frame.
- Chart 3: Gene auf ihren Bereich normiert (`(m − lo)/(hi − lo)`), eine Linie pro Gen, kleine Legende.
- Neuer Punkt: Linie wächst über 0.5 s zum neuen Punkt (lineare Interpolation des letzten Segments), damit man das Wachsen sieht.
- Look: helles Papier `#f4f1e8`, dunkle Achsen, 2.5 px Linien, Systemschrift. Farben: Population grün, Geburten blau, Tote rot, Gene vier gut unterscheidbare Töne.

## Formeln

- x-Stauchung: `x_i = left + i · width / (n − 1)`
- y: `y = bottom − v / (max · 1.1) · height`, `max` = Maximum der sichtbaren Reihe

## Dateien

Neu: `src/render/charts.js`. Geändert: `src/render/station1.js`.

## Fertig, wenn

- [ ] Drei Panels sichtbar, Linien wachsen pro Tag
- [ ] Nach Neustart der s1-Sim beginnen die Diagramme leer
- [ ] Draw-Calls pro Frame steigen durch die Charts nicht (Texturen nur bei neuem Tag aktualisiert)

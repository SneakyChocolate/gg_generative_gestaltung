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

- [x] Drei Panels sichtbar, Linien wachsen pro Tag
- [x] Nach Neustart der s1-Sim beginnen die Diagramme leer
- [x] Draw-Calls pro Frame steigen durch die Charts nicht (Texturen nur bei neuem Tag aktualisiert)

## Ergebnis

**Dateien:** neu `src/render/charts.js`, geändert `src/render/station1.js` (legt die drei Panels an und ruft pro Frame `chart.update(sim.stats, time)` auf).

**Umsetzung:** `createChart(title, series)` erzeugt einen Canvas 512×320 auf einer Plane 12×7,5 mit `MeshBasicMaterial({ toneMapped: false })`. Eine Reihe ist `{ key, color, label?, range? }` und liest `stats[key]`. Mit `range` wird sie auf `(m − lo)/(hi − lo)` normiert. Die Panels stehen wie in der Demo bei x = −13/0/13 relativ zu Station 1, y = 6, z = −18. Papier `#f4f1e8`, dunkle Achsen, Linien 2,5 px, Systemschrift. Population grün, Geburten blau, Tote rot, Gene in vier Okabe-Ito-Tönen (Tempo, Sicht, Torkeln, Größe). Ab zwei Reihen gibt es eine kleine Legende. x und y folgen den Formeln im Ticket, mit `max = max(1, alle sichtbaren Werte des Panels)`. Für die normierten Gene ergibt das eine feste Skala von 0 bis 1. Neues Segment: Es wächst über 0,5 s linear zum neuen Punkt. NaN-Mittelwerte (Population 0) unterbrechen die Linie. Neu gezeichnet wird nur, wenn sich die Länge der Reihe ändert, und danach 0,5 s lang für das Wachsen.

**Geprüft:**

- Playwright, Station 1 allein, s1 Seed 1: Nach 3 Tagen ist die Linie bis zum 3. Punkt gewachsen. 0,27 s nach einer Dämmerung ist das letzte Segment etwa halb gezeichnet. Nach dem Aussterben (4 Tage mit Population 0 und NaN-Genen) enden die Gen-Linien sauber, und Population sowie Tote laufen bei 0 weiter. Kein Fehler.
- Echte Seite `?seed=1`: Vor dem Aussterben sind die Diagramme gefüllt. Nach dem Neustart (Screenshots bei 47–65 s) sind sie leer, und ab dem 2. Tag erscheinen wieder Linien.
- Draw-Calls (`renderer.info.render.calls`), gemessen an Start, Tag 3, während des Wachsens, Tag 5, Tag 6 und nach dem Aussterben: immer 4 (Station-Plane plus 3 Panels). Die Panels kosten also einmalig 3 Calls, und es kommen keine dazu. Ein Panel neu zu zeichnen kostet etwa so viel wie die Station-Textur (siehe NS-017) und passiert nur in den 0,5 s nach einer Dämmerung.

**Screenshot:** [img/NS-018-diagramme.png](../img/NS-018-diagramme.png)

**Abweichungen:** Wegen der Wachs-Animation wird die Textur 0,5 s pro Tag lang jeden Frame hochgeladen, nicht nur einmal pro Tag. Mit nur einem Punkt wird nichts gezeichnet (Formel mit `n − 1`). Nach einem Neustart bleiben die Diagramme deshalb etwa 2 Tage (≈ 12 s) leer.

**Offen / Beobachtung Sim:** In s1 starten alle Gen-Mittelwerte bei etwa 0,5 (gleichverteilt) und bewegen sich bis zum Aussterben kaum. Geburten gibt es fast keine. Das Gen-Diagramm zeigt daher bisher wenig Selektion. Das hängt am Balancing (NS-016), nicht an den Diagrammen.

# NS-054 Dauertest 30 Minuten

Meilenstein: M6 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-053

## Ziel

Beleg, dass die Szene 30 Minuten ohne Absturz, Speicherleck oder fps-Einbruch läuft.

## Kontext

Bewertungspunkt „funktionsfähige Lösung“. Bei einer Präsentation oder Ausstellung läuft die Szene lange am Stück. Die Statistik-Arrays wachsen (NS-015). Geometrien beim Neustart müssen freigegeben werden (NS-053).

## Umsetzung

- `?soak` in `main.js`: hängt `window.__soak = { renderer, sims }` an.
- `tools/soak.mjs <minuten>`: Playwright mit System-Chrome (wie NS-010, aber **mit GPU**, `headless: false`), alle 10 s loggen: fps (rAF-Zähler), `renderer.info.memory.geometries`, `.textures`, `performance.memory.usedJSHeapSize`, Population pro Sim. CSV nach `videos/soak.csv`.
- Auswertung am Ende: Anstieg von Geometrien/Texturen = Fehler, Heap-Wachstum > 20 % zwischen Minute 5 und 30 = verdächtig.

## Fertig, wenn

- [ ] 30-min-Lauf auf dem Präsentations-Laptop, CSV und Zusammenfassung im Ergebnis
- [ ] Keine Lecks, fps-Minimum ≥ 50

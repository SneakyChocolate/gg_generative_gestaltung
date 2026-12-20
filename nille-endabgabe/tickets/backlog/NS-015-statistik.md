# NS-015 Statistik pro Tag

Meilenstein: M2 · Kategorie: sim · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-013

## Ziel

`sim.stats` sammelt pro Tag die Zahlen, die die Diagramme in Station 1 und das Endbild brauchen.

## Umsetzung

`stats.js`: `createStats()`, `recordDay(sim)` (aufgerufen in `onDawn`, siehe NS-012).

```js
sim.stats = {
  population: [],               // count bei Tagesanbruch
  births: [], deaths: [],       // Summen des vergangenen Tages
  meanSpeed: [], meanSight: [], meanDrunk: [], meanSize: [],
  jobs: [],                     // [porter, vision, speed] Anzahl
  birthsToday: 0, deathsToday: 0,
};
```

- `histogram(sim, gene, bins = 12)` → Array für das Endbild (aktueller Zustand, nicht pro Tag).
- Arrays wachsen unbegrenzt. Bei 6 s/Tag sind das 600 Einträge pro Stunde, unkritisch.

## Dateien

Neu: `src/sim/stats.js`, `src/sim/stats.test.js`. Geändert: `src/sim/sim.js`, `src/sim/life.js` (Zähler).

## Fertig, wenn

- [ ] Test: Nach 5 Tagen haben alle Tages-Arrays Länge 5
- [ ] Test: `population[d] === population[d−1] + births[d] − deaths[d]`
- [ ] `tools/run.mjs` gibt zusätzlich die Gen-Mittelwerte pro Tag aus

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

- [x] Test: Nach 5 Tagen haben alle Tages-Arrays Länge 5
- [x] Test: `population[d] === population[d−1] + births[d] − deaths[d]`
- [x] `tools/run.mjs` gibt zusätzlich die Gen-Mittelwerte pro Tag aus

## Ergebnis

Dateien:

- neu `src/sim/stats.js`: `createStats()`, `recordDay(sim)` (hängt pro Tag `population`, `births`, `deaths`, `starved`, die vier Gen-Mittelwerte und `jobs` an und setzt die Tageszähler zurück), `histogram(sim, gene, bins = 12)` über `params.genes[gene]`.
- neu `src/sim/stats.test.js`: die zwei Pflichttests plus Histogramm-Test.
- geändert `src/sim/sim.js`: `sim.stats = createStats()` in `reset`, `onDawn` = Fütterung → Fortpflanzung → `recordDay` → `day++`.
- geändert `src/sim/life.js`: zählt zusätzlich `starvedToday` (Tod bei `energy ≤ 0`). Die Zähler `birthsToday`/`deathsToday` gab es schon seit NS-011/NS-013.
- geändert `src/sim/life.test.js`: Kapazitätstest prüft jetzt `stats.births`, weil `birthsToday` täglich zurückgesetzt wird.
- geändert `tools/run.mjs`: eine Zeile pro Tag statt alle 10 s, mit Geburten, Toden, Verhungerten, Vorrat (gerundet), Feldsummen, Gen-Mittelwerten und ms/Tick. `--seconds` gilt weiter und wird in Tage umgerechnet.

Zusätzliches Feld `starved` (Arrays pro Tag, plus `starvedToday`): Todesursachen werden für das Balancing gebraucht (verhungert vs. Alter = `deaths − starved`). Die Namen aus dem Ticket sind unverändert.

Geprüft:

- `npm test` → `tests 30, pass 30, fail 0`.
- `population[0] = startCount + births[0] − deaths[0]`, danach `population[d] = population[d−1] + births[d] − deaths[d]` für d = 1…4 (s2, Seed 1, Feld 64).
- `node tools/run.mjs --station s2 --seconds 60` (noch Ticket-Params, darum Aussterben):

```
day     t  pop birth death starv  stock    blue    white    green  speed  sight drunk  size  ms/tick
  1     6  502     2     0     0      0    922.2      2.3      3.2   89.8    402  2.22 0.992    1.235
  2    12  473     0    29    29      0    978.4     14.8     21.9   88.6    402  2.21 0.991    1.203
  3    18  310     3   166   166      0    733.7     38.7     17.7   83.2    403  2.19 0.973    1.116
  4    24  115     2   197   197      0    425.3     31.9     15.3   78.7    399  2.13 0.956    0.998
  5    30   29     1    87    87      0    203.5     11.6     11.9   85.4    405  2.18 0.981    0.919
```

Hinweise:

- Bei Population 0 sind die Mittelwerte `NaN`. Diagramme sollten solche Tage auslassen.
- `jobs[d]` ist ein Array `[porter, vision, speed]` pro Tag.


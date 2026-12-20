# NS-013 Fütterung, Fortpflanzung, Vererbung, Mutation

Meilenstein: M2 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-012 · ⚠ NS-105

## Ziel

Bei Tagesanbruch werden die Ameisen im Nest aus dem Vorrat gefüttert, satte Ameisen bekommen Nachwuchs mit mutierten Genen. Über Tage verschieben sich die Gen-Mittelwerte: natürliche Selektion.

## Kontext

Das ist der Kern der Arbeit und der Teil, den das Original nie fertig hatte. Die Regel muss sich im Vortrag in einem Satz erklären lassen: *„Wer satt ist, bekommt ein Kind, das ihm fast gleicht. Wer hungert, stirbt.“*

## Umsetzung

`life.js`:

- `feedFromStock(sim)`: Agenten im Nest in zufälliger Reihenfolge (Fisher-Yates mit `sim.rng`), jeder isst `min(E_MAX − energy, stock·FOOD_ENERGY)`, `stock` sinkt entsprechend. Wer nicht im Nest ist, bekommt nichts.
- `reproduce(sim)`: Kandidaten = im Nest und `energy ≥ E_REPRO`, in zufälliger Reihenfolge, solange `count < nest.capacity`:
  - Eltern: `energy -= E_CHILD`
  - Kind: Position im Nest, `energy = E_CHILD · 0.8`, `age = 0`, Gene mutiert (Formel), Job mit Wahrscheinlichkeit `P_JOB` neu gewürfelt, sonst geerbt
  - `stats.birthsToday++`
- Ungeschlechtlich (ein Elternteil). Crossover ist bewusst nicht drin: einfacher zu erklären, Selektion trotzdem sichtbar.

Params: `E_REPRO = 75`, `E_CHILD = 35`, `MUT_SIGMA = 0.06`, `P_JOB = 0.05`.

## Formeln

Mutation pro Gen mit Grenzen `[lo, hi]`: `g' = clamp(g + rng.gauss()·MUT_SIGMA·(hi − lo), lo, hi)`.

## Offene Entscheidung (NS-105)

Ungeschlechtlich (Default) oder zwei Eltern mit Crossover? Futter nur aus dem Vorrat oder auch direkt am Pallet (Default: beides)?

## Dateien

Geändert: `src/sim/life.js`, `src/sim/life.test.js`, `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [ ] Test: Mutation hält alle Gene in ihren Grenzen (10.000 Mutationen)
- [ ] Test: Kapazität wird nie überschritten
- [ ] Selektionstest: s2-Lauf über 60 Tage mit absichtlich hohem `C1` → Mittelwert von `gSpeed` sinkt gegenüber Tag 0 (Zahlen ins Ergebnis)
- [ ] Ohne Selektionsdruck (alle `C = 0`, reichlich Futter) bleiben die Mittelwerte im Rauschen (Gegenprobe)

## Quellen

- Karl Sims 1994, *Evolving Virtual Creatures*, SIGGRAPH. Mutation von Parametern mit Grenzen
- Fisher-Yates: https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle

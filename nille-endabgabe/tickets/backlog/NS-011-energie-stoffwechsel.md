# NS-011 Energie, Stoffwechsel und Tod

Meilenstein: M2 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-006 · ⚠ NS-105

## Ziel

Jede Ameise verbraucht Energie abhängig von ihren Genen und stirbt bei 0 Energie oder an Altersschwäche. Damit entsteht Selektionsdruck.

## Kontext

Ohne Kosten würden alle Gene zum Maximum wandern (schneller und weitsichtiger ist immer besser). Die Kosten erzeugen den Zielkonflikt, der Selektion sichtbar macht: Schnelle finden mehr Futter, verhungern aber schneller. Größe skaliert wie bei echten Tieren unterproportional (Kleiber: Grundumsatz ∝ Masse^0.75).
Altersgrenze: Ohne sie füllt sich das Nest bis zur Kapazität, und es gibt keine Geburten mehr, also keine Selektion.

## Umsetzung

`life.js`: `metabolize(sim, dt)`:

- `energy -= cost·dt` (Formel unten), `age += dt`.
- Draußen bei Nacht (ab NS-012): Kosten ×2.
- Tod, wenn `energy ≤ 0` oder `age > maxAge` → `agents.remove(i)`, `stats.deathsToday++`. Rückwärts iterieren wegen Swap-Remove.
- `maxAge` pro Agent beim Spawn: `MAX_AGE_DAYS · DAY_SECONDS · rng.range(0.8, 1.2)` (neues Float32-Feld `maxAge` in `agents.js`).
- Fressen am Pallet (NS-006): `energy = min(E_MAX, energy + FOOD_ENERGY)`.

Params (Startwerte, Balancing in NS-016): `E_MAX = 100`, `E_START = 70`, `FOOD_ENERGY = 35`, `C0 = 1.2`, `C1 = 1.5`, `C2 = 0.8`, `MAX_AGE_DAYS = 10`.

## Formeln

`cost = C0·gSize^0.75 + C1·gSize·(v / 100)² + C2·(gSight / 400)`, mit `v` = tatsächliches Tempo inklusive Job-Bonus.
Bewegung kostet quadratisch mit dem Tempo, wie Luftwiderstand. Ein schnelles Gen lohnt sich also nur, wenn es mehr Futter bringt.

## Offene Entscheidung (NS-105)

Ist das Kostenmodell so gewollt? Gibt es ein Gen „Größe“ (Original: nein, Konzept: ja)?

## Dateien

Neu: `src/sim/life.js`, `src/sim/life.test.js`. Geändert: `src/sim/agents.js`, `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [ ] Test: Agent ohne Futter stirbt nach `E_START / cost` Sekunden (±1 Tick)
- [ ] Test: Bei gleichen anderen Genen stirbt der schnellere Agent früher
- [ ] `node tools/run.mjs --station s2 --seconds 600`: Population schwankt, stirbt aber nicht in 60 s aus (Ausgabe ins Ergebnis)

## Quellen

- Kleiber's law: https://en.wikipedia.org/wiki/Kleiber%27s_law

# NS-006 Nest, Futter und Sammel-Zustände

Meilenstein: M1 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-005 · ⚠ NS-105

## Ziel

Ameisen suchen Futter, tragen es heim, legen dabei die richtigen Pheromone, und es entstehen von selbst Straßen zwischen Nest und Futterquellen.

## Kontext

Regeln aus dem Original: Suchende folgen Grün, dann Weiß. Gesättigte folgen Blau oder laufen direkt zum Nest. Futterquellen (Pallets) mit je 20 Einheiten: 1 nahe beim Nest, viele weit verstreut.
Damit eine Spur eine **Richtung** hat, sinkt die Ablagestärke mit der Zeit seit der letzten Quelle (Nest bzw. Futter). Blau ist dann nahe am Nest stark und zeigt nach Hause, Weiß ist nahe am Futter stark und zeigt zum Futter. Das ist der Trick aus Lagues Ant-Simulation.

## Umsetzung

`food.js`:

- `createFood(rng, params)`: 1 Pallet bei Distanz 600 vom Nest, `params.foodFar` (s2: 30) gleichverteilt mit Distanz > 900 zum Nest. `amount = 20`.
- `forage(sim, dt)` pro Agent:
  - `tSinceSource += dt`
  - **Suchend** (`carrying = 0`): Gewichte `[0, 1, 2]`. Futter in `gSight` → Ziel = Futter. Bei Kontakt (`d < 30`): `amount -= 1`, Agent frisst sofort (`energy += FOOD_ENERGY`, kommt mit NS-011), Porter: `carrying = 1`, `heading += π`. Scouts (Job 1, 2): grünen Burst legen (`a = 1`), weitersuchen. `tSinceSource = 0`.
  - **Tragend**: Gewichte `[1, 0, 0]`. Nest in `gSight` → Ziel = Nest. Im Nest (`d < radius`): `nest.stock += 1`, `carrying = 0`, `heading += π`, `tSinceSource = 0`.
  - Ablage jeden Tick: suchend Kanal 0, tragend Kanal 1, Stärke siehe Formeln.
- Leere Pallets bleiben vorerst leer (Nachwachsen: NS-014).

Vision Scout (Job 1): `sight ×1.5`. Speed Scout: Tempo in NS-005.

## Formeln

Ablagestärke: `a = A0 · dt · exp(−tSinceSource / τ_src)`, mit `A0 = 3`, `τ_src = 20 s`.

## Offene Entscheidung (NS-105)

Tragen Scouts auch Futter, oder nur Porter (wie im Original)? Default hier: **nur Porter tragen**, Scouts markieren grün.

Stand 2026-12-20: NS-105 noch offen, mit Default gestartet. Umsetzen so, dass ein Wechsel nur einen Param braucht (z. B. `PARAMS.scoutsCarry = false`).

## Dateien

Neu: `src/sim/food.js`, `src/sim/food.test.js`. Geändert: `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [x] Test: Nach 60 s Sim-Zeit (s2, Seed 1) ist `nest.stock > 0`
- [x] Test: Mittelwert des weißen Kanals entlang der Linie Nest → nächstes Pallet ist ≥ 3× höher als auf einer gleich langen Linie in eine leere Richtung
- [x] Im Debug-Viewer (NS-008) sichtbar: Straßen bilden sich innerhalb ~1 min

## Quellen

- Deneubourg, Aron, Goss, Pasteels 1990, *The self-organizing exploratory pattern of the Argentine ant*, Journal of Insect Behavior 3(2)
- Sebastian Lague, *Coding Adventure: Ant and Slime Simulations* (2021)
- Dorigo & Stützle 2004, *Ant Colony Optimization*, Kap. 1

## Ergebnis

Dateien:

- neu `src/sim/food.js`: `createFood(rng, params, nest)` (1 Pallet in Distanz 600, `foodFar` Pallets gleichverteilt in der Welt mit Distanz > 900, je 20 Einheiten) und `forage(sim, dt)` mit den Zuständen aus dem Ticket. Ziel (Futter bzw. Nest in Sicht) wird in `sim.target` geschrieben, das `moveAgents` aus NS-005 liest. Kanal-Gewichte pro Zustand liegen seit NS-005 in `params.weights`.
- neu `src/sim/food.test.js`: die zwei Pflichttests (ein gemeinsamer 60-s-Lauf s2, Seed 1) und ein Test für den Schalter `scoutsCarry`.
- geändert `src/sim/params.js`: `visionScoutBoost 1.5`, `A0 3`, `tauSrc 20`, `foodFar 30`, `scoutsCarry false`, `scoutRest 30`.
- geändert `src/sim/sim.js`: `sim.food` in `reset`, `step` = `forage` → `moveAgents` → `updateField` → Uhr.

NS-105 (vorläufig): nur Porter tragen, Scouts markieren grün. Umschalten mit `params.scoutsCarry = true`, dann verhalten sich Scouts beim Futter wie Porter.

Geprüft:

- `npm test` → `tests 16, pass 16, fail 0`.
- s2, Seed 1: `nest.stock` nach 60 s = 102.
- Weißer Kanal: Mittel über 60 Messungen (jede Sim-Sekunde) entlang Nest → nächstes Pallet, das noch Futter hat, geteilt durch dasselbe auf einer gleich langen Linie in die Richtung mit dem größten Winkelabstand zu allen Pallets: Seed 1 → 11.6 (Seeds 2–5: 6.5, 9.5, 7.6, 3.2).
- Sichtprüfung ohne Debug-Viewer (Feld als PNG gerendert, `/private/tmp/claude-502/s/602680381027/scratchpad/default-20s.png` und `default-60s.png`, temporär): Nach 20 s laufen weiße Straßen von mehreren Pallets zum Nest, nach 60 s steht ein verzweigtes blaues Netz zwischen Nest und Pallets.

Abweichungen / offen:

- **Neuer Param `scoutRest = 30` s:** Ein Scout ignoriert Futter, bis `tSinceSource > scoutRest`. Ohne diese Ruhezeit steht ein Scout im Pallet, sieht es weiter als Ziel und frisst jeden Tick eine Einheit. Gemessen mit `scoutRest = 0`: alle Pallets nach wenigen Sekunden leer, `nest.stock = 0` nach 60 s. Wenn NS-011 Hunger bringt, kann das durch „frisst nur, wenn nicht satt“ ersetzt werden.
- `createFood` bekommt zusätzlich `nest` (Ticket: `createFood(rng, params)`), damit die Abstände sich auf das Nest beziehen statt auf einen festen Ursprung.
- „Nächstes Pallet“ im Test = nächstes Pallet, das noch Futter hat, jede Sekunde neu bestimmt. Grund: Das nahe Pallet (20 Einheiten) ist mit den Ticket-Werten nach 5–6 s leer (Seeds 1–5), danach gibt es dorthin keine Straße mehr.
- Futter ist knapp: Nach ~140 s sind alle 620 Einheiten weg, rund zwei Drittel davon haben Scouts gefressen. Nach 300 s tragen noch 34–58 Porter Futter und finden nicht heim (Blau verdunstet mit τ = 4 s, bevor sie aus 1000+ Entfernung zurück sind). Ich habe keine Ticket-Zahlen geändert, weil Straßen sich bilden und beide Tests klar bestehen. Das gehört zu NS-014 (Nachwachsen) und NS-016 (Balancing).
- `energy += FOOD_ENERGY` fehlt noch, kommt mit NS-011.
- Punkt 3 (Debug-Viewer) bleibt offen, NS-008 gibt es noch nicht.

Nachtrag (NS-008): Im Debug-Viewer (s2, Seed 1, Echtzeit) stehen nach ~17 s weiße Straßen vom Nest zu mehreren Pallets, nach 60 s ein verzweigtes Netz (`tickets/img/NS-008-60s.png`). Punkt 3 ist damit erfüllt.

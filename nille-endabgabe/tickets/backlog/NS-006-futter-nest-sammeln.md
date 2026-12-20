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

## Dateien

Neu: `src/sim/food.js`, `src/sim/food.test.js`. Geändert: `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [ ] Test: Nach 60 s Sim-Zeit (s2, Seed 1) ist `nest.stock > 0`
- [ ] Test: Mittelwert des weißen Kanals entlang der Linie Nest → nächstes Pallet ist ≥ 3× höher als auf einer gleich langen Linie in eine leere Richtung
- [ ] Im Debug-Viewer (NS-008) sichtbar: Straßen bilden sich innerhalb ~1 min

## Quellen

- Deneubourg, Aron, Goss, Pasteels 1990, *The self-organizing exploratory pattern of the Argentine ant*, Journal of Insect Behavior 3(2)
- Sebastian Lague, *Coding Adventure: Ant and Slime Simulations* (2021)
- Dorigo & Stützle 2004, *Ant Colony Optimization*, Kap. 1

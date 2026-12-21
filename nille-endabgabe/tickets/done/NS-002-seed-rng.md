# NS-002 Seedbarer Zufall

Meilenstein: M1 · Kategorie: sim · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-001

## Ziel

`createRng(seed)` liefert gleichverteilte und normalverteilte Zufallszahlen, bei gleichem Seed immer dieselbe Folge.

## Kontext

Jeder Durchlauf soll anders sein (Aufgabe), aber zum Debuggen und Balancing muss sich ein Lauf exakt wiederholen lassen. Darum läuft aller Zufall in `sim/` über diesen RNG. `Math.random` ist in `sim/` verboten.

## Umsetzung

- `mulberry32` aus `../../ha5/noise.js` kopieren (Quelle im Dateikopf).
- API: `const rng = createRng(seed)` mit `rng()` → `[0, 1)`, `rng.range(a, b)`, `rng.int(n)` → `0..n-1`, `rng.gauss()` → Standardnormalverteilung, `rng.pick(array)`.
- Seed aus URL in `main.js`: `?seed=1234`. Ohne Parameter: `(Date.now() ^ (performance.now() * 1000)) >>> 0`. Seed in der Konsole ausgeben, damit sich ein schöner Lauf wiederholen lässt.

## Formeln

Box-Muller: `u1 = 1 - rng()`, `u2 = rng()`, `z = sqrt(-2·ln(u1)) · cos(2π·u2)`. `1 - rng()` verhindert `ln(0)`.

## Dateien

Neu: `src/sim/rng.js`, `src/sim/rng.test.js`. Geändert: `src/main.js` (Seed lesen).

## Fertig, wenn

- [x] Test: zwei RNGs mit gleichem Seed liefern 1000 identische Werte, unterschiedliche Seeds nicht
- [x] Test: Mittelwert von 10.000 `gauss()` liegt in ±0.05, Standardabweichung in 1 ± 0.05
- [x] `node --test src/sim/` grün

## Quellen

- Mulberry32: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
- Box-Muller: https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform

## Ergebnis

Dateien:

- neu `src/sim/rng.js`: `createRng(seed)` mit `rng()`, `range`, `int`, `gauss` (Box-Muller wie oben), `pick`. `mulberry32` aus `ha5/noise.js` kopiert, Quelle im Dateikopf.
- neu `src/sim/rng.test.js`: Determinismus (1000 Werte, gleicher vs. anderer Seed) und `gauss`-Statistik (10.000 Werte, Seed 42).
- geändert `src/main.js`: liest `?seed=`, sonst `(Date.now() ^ (performance.now() * 1000)) >>> 0`, gibt `seed … (wiederholen mit ?seed=…)` in der Konsole aus.

Geprüft:

- `npm test` → `tests 2, pass 2, fail 0`.
- Gegenprobe `gauss` mit Seeds 1, 2, 3, 99, 123456: Mittelwert max. |0.020|, Std. 0.989–1.013.
- `curl http://localhost:5173/src/main.js` → 200 (Vite transformiert ohne Fehler). Konsolenausgabe im Browser nicht angesehen.

Offen: `seed` in `main.js` wird erst genutzt, wenn eine Sim angebunden ist (`createSim(PARAMS.sX, seed)`, späteres Ticket).

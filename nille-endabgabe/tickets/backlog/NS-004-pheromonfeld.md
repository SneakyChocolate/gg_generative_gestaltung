# NS-004 Pheromonfeld als Grid

Meilenstein: M1 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-003

## Ziel

Ein Feld mit drei Kanälen, in das Agenten Pheromon legen, das verdunstet, leicht verläuft und an beliebigen Weltpositionen ausgelesen werden kann.

## Kontext

Im Original (Java) waren Pheromone einzelne Kreis-Objekte mit Lebenszeit ~10 s. Kam eine Ameise an ein gleichartiges vorbei, verstärkte sie es (+0.1 Intensität, +10 s), statt ein neues zu legen. So entstanden Straßen. Ein Grid bildet genau das nach (Ablegen auf vorhandenes Pheromon = Verstärkung) und kostet konstant, egal wie viele Agenten.
Kanäle: `0 blau` = gelegt beim Suchen (zeigt zum Nest), `1 weiß` = gelegt beim Heimtragen (zeigt zum Futter), `2 grün` = Futtermarke.
Das Feld bleibt auf der CPU, weil die Agenten es jeden Tick lesen. GPU-Readback wäre teurer. Für die Darstellung wird es später als Textur hochgeladen (NS-021).

## Umsetzung

- `field.js`: `createField(n, worldSize)` → `{ n, data: Float32Array(n*n*3) }`, Index `(gy·n + gx)·3 + c`.
- `deposit(field, x, y, c, amount)`: nächste Zelle, gesättigt addieren (siehe Formeln).
- `sample(field, x, y, c)`: bilinear interpoliert, außerhalb = 0.
- `sampleWeighted(field, x, y, w0, w1, w2)`: Summe der drei Kanäle mit Gewichten, in einem Durchgang.
- `updateField(field, dt, params)`: erst Diffusion, dann Verdunstung, alle drei Kanäle. Diffusion als separierbarer 3er-Boxfilter (horizontal, dann vertikal) in einen wiederverwendeten Scratch-Buffer. Kein `new` pro Tick.
- Params: `tau = [4, 4, 8]` Sekunden, `diffuse = 0.3`, `depositMax = 1`.

## Formeln

- Welt → Grid: `gx = (x / W + 0.5) · n - 0.5`, analog `gy`.
- Gesättigte Verstärkung: `F ← F + a·(1 − F)`. Viele Ameisen auf derselben Spur nähern sich 1, ohne Clamp-Kante.
- Verdunstung: `F ← F · exp(−dt / τ)`. Mit `τ = 4 s` sind nach 10 s noch 8 % übrig, das passt zum Original.
- Diffusion: `F ← F + D·dt·(blur3x3(F) − F)` mit `D = diffuse`.

## Dateien

Neu: `src/sim/field.js`, `src/sim/field.test.js`. Geändert: `src/sim/sim.js` (Feld anlegen, `updateField` in `step`), `src/sim/params.js`.

## Fertig, wenn

- [ ] Test: Deposit in der Mitte, `sample` an derselben Stelle > 0, weit weg = 0
- [ ] Test: Nach `τ` Sekunden ohne Deposit ist der Wert auf ≈ 1/e gefallen (Toleranz 5 %, Diffusion dafür auf 0)
- [ ] Test: Diffusion erhält die Summe (ohne Verdunstung, Rand ausgenommen) auf 1 % genau
- [ ] `updateField` bei n = 256 unter 2 ms in Node (einmal messen, Zahl ins Ergebnis)

## Quellen

- Jones 2010, *Characteristics of pattern formation and evolution in approximations of Physarum transport networks*, Artificial Life 16(2). Abschnitt zum Trail-Map-Update (Deposit, Diffuse, Decay)
- Original-Regeln: `../ressources/konzept.md`, Abschnitt „Das Original“

# NS-007 Headless-Runner und Determinismus-Test

Meilenstein: M1 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-006

## Ziel

Eine Sim läuft ohne Browser im Terminal, gibt eine Kurzzusammenfassung aus, und ein Test beweist Determinismus.

## Umsetzung

1. `tools/run.mjs`: `node tools/run.mjs --station s2 --seed 1 --seconds 300` → alle 10 Sim-Sekunden eine Zeile: Zeit, Population, Nest-Vorrat, Summe der Feld-Kanäle, ms pro Tick (Mittel).
2. `src/sim/sim.test.js`: Zwei Sims, gleicher Seed, je 3000 Ticks → Hash über alle Agenten-Arrays und das Feld identisch. Anderer Seed → anderer Hash. Hash: FNV-1a über die Bytes der Typed Arrays (`new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)`).

## Formeln

FNV-1a 32 bit: `h = 2166136261`, pro Byte `h ^= b; h = Math.imul(h, 16777619) >>> 0`.

## Dateien

Neu: `tools/run.mjs`, `src/sim/sim.test.js`.

## Fertig, wenn

- [x] `node tools/run.mjs --station s2 --seed 1 --seconds 300` läuft durch, Ausgabe ins Ergebnis kopieren
- [x] Determinismus-Test grün
- [x] ms pro Tick für s2 notiert (Basis für das Performance-Gate NS-023)

## Ergebnis

Dateien:

- neu `tools/run.mjs`: `node tools/run.mjs --station s2 --seed 1 --seconds 300` (Argumente über `node:util` `parseArgs`, Defaults s2 / 1 / 300). Alle 10 Sim-Sekunden eine Zeile: Zeit, Population, Nest-Vorrat, Summe je Feld-Kanal (blau, weiß, grün), ms pro Tick gemittelt über die letzten 10 s.
- neu `src/sim/sim.test.js`: s2, je 3000 Ticks, FNV-1a über alle Typed Arrays in `sim.agents` (inkl. `id`, `job`, `carrying`) und `sim.field.data`. Seed 1 zweimal → gleicher Hash, Seed 2 → anderer Hash.

Geprüft:

- `npm test` → `tests 17, pass 17, fail 0` (Determinismus-Test ~8.7 s, ganze Suite ~9 s). Hash Seed 1 nach 3000 Ticks: `43e6c439`.
- `node tools/run.mjs --station s2 --seed 1 --seconds 300` (Node 26, MacBook):

```
station s2 seed 1
    t  pop  stock   blue    white    green  ms/tick
   10  500     19   2352.9     61.1      0.0    1.103
   20  500     30   1866.9    388.3      0.0    1.063
   30  500     56   1275.3    511.8      0.0    1.036
   40  500     77   1669.7    424.1     55.8    1.107
   50  500     94   1559.4    304.5     30.1    1.062
   60  500    102   1241.7    236.7     17.1    1.051
   70  500    107   1142.5    207.9     32.3    1.060
   80  500    113   1090.8    168.4     24.5    1.049
   90  500    115    914.4    130.2     16.2    1.036
  100  500    119    740.6    100.6     10.3    1.037
  110  500    126    596.4     66.6      7.9    1.032
  120  500    130    484.1     45.9      5.5    1.028
  130  500    131    375.3     34.6      3.8    1.030
  140  500    132    270.4     22.1      2.2    1.032
  150  500    132    179.6     13.5      0.6    1.020
  160  500    132    112.1      8.3      0.2    1.022
  170  500    133     74.6      5.0      0.0    1.021
  180  500    133     48.6      3.1      0.0    1.020
  190  500    133     30.1      1.9      0.0    1.026
  200  500    134     25.3      1.1      0.0    1.023
  210  500    136     30.1      0.7      0.0    1.022
  220  500    137     27.4      0.4      0.0    1.022
  230  500    141     41.1      0.2      0.0    1.022
  240  500    145     53.6      0.1      0.0    1.021
  250  500    149     73.4      0.1      0.0    1.023
  260  500    151     63.2      0.0      0.0    1.023
  270  500    155     58.4      0.0      0.0    1.024
  280  500    160     78.0      0.0      0.0    1.021
  290  500    164     88.7      0.0      0.0    1.021
  300  500    166     78.1      0.0      0.0    1.023
```

- **ms pro Tick s2: ~1.02–1.11 ms** (500 Agenten, Feld 256²), also gut 900 Ticks/s oder rund 30× Echtzeit. Davon entfallen ~0.87 ms auf `updateField` (Messung NS-004). Basis für NS-023.

Abweichungen / offen:

- Population bleibt 500, Tod und Geburt kommen mit NS-011 / NS-013.
- Ab ~140 s ist alles Futter weg (siehe NS-006), Weiß und Grün gehen gegen 0. Der Vorrat steigt danach noch langsam, weil verirrte Porter zufällig ins Nest finden.


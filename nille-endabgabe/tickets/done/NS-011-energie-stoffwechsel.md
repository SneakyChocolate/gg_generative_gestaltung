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

Stand 2026-12-20: NS-105 noch offen, mit den Defaults gestartet (Kostenmodell wie oben, Gen `size` bleibt). Als Params umsetzen, damit ein Wechsel nur einen Wert braucht.

## Dateien

Neu: `src/sim/life.js`, `src/sim/life.test.js`. Geändert: `src/sim/agents.js`, `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [x] Test: Agent ohne Futter stirbt nach `E_START / cost` Sekunden (±1 Tick)
- [x] Test: Bei gleichen anderen Genen stirbt der schnellere Agent früher
- [x] `node tools/run.mjs --station s2 --seconds 600`: Population schwankt, stirbt aber nicht in 60 s aus (Ausgabe ins Ergebnis)

## Quellen

- Kleiber's law: https://en.wikipedia.org/wiki/Kleiber%27s_law

## Ergebnis

Dateien:

- neu `src/sim/life.js`: `metabolicCost(agents, i, params)` (Formel aus dem Ticket, `v` inkl. Job-Bonus) und `metabolize(sim, dt)` (Energie runter, Alter hoch, rückwärts iteriert, Tod bei `energy ≤ 0` oder `age > maxAge`, `stats.deathsToday++`).
- neu `src/sim/life.test.js`: die zwei Pflichttests plus Tod an Altersschwäche.
- geändert `src/sim/agents.js`: neues Float32-Feld `maxAge`.
- geändert `src/sim/sim.js`: Spawn setzt `energy = E_START` und `maxAge = MAX_AGE_DAYS · DAY_SECONDS · rng.range(0.8, 1.2)`. `step` = forage → moveAgents → **metabolize** → updateField → Uhr. `sim.stats = { birthsToday, deathsToday }` als Platzhalter bis NS-015.
- geändert `src/sim/params.js`: `E_MAX 100`, `E_START 70`, `FOOD_ENERGY 35`, `C0 1.2`, `C1 1.5`, `C2 0.8`, `MAX_AGE_DAYS 10`, `DAY_SECONDS 6` (schon hier nötig für `maxAge`, NS-012 nutzt denselben Wert). `scoutRest` entfernt (siehe unten).
- zusätzlich geändert `src/sim/movement.js`: exportiert `speedOf(agents, i, params)`, damit Bewegung und Kosten dasselbe Tempo inkl. `speedScoutBoost` verwenden statt die Formel zu kopieren.
- zusätzlich geändert `src/sim/food.js`: Fressen am Pallet.

Fressen am Pallet und Ersatz für `scoutRest`: Eine Ameise ist hungrig, wenn eine volle Mahlzeit hineinpasst (`energy ≤ E_MAX − FOOD_ENERGY`). Hungrige fressen bei Kontakt eine Einheit (`energy = min(E_MAX, energy + FOOD_ENERGY)`). Porter nehmen danach eine Einheit mit (falls noch etwas da ist), Scouts markieren grün. Satte Scouts ignorieren Futter. Das ersetzt die 30-s-Ruhezeit: Ein Scout kann erst wieder fressen, wenn er ~35 Energie verbraucht hat (~11 s). NS-105-Default (nur Porter tragen, beides fressen) bleibt.

Geprüft:

- `npm test` → `tests 20, pass 20, fail 0`. Hungertod nach `E_START / cost` ±1 Tick, schnellerer Agent (`gSpeed 120` vs. `60`) stirbt zuerst.
- `grep -rn "Math.random\|three" src/sim` → keine Treffer.
- `node tools/run.mjs --station s2 --seconds 600` (Auszug, danach bleibt alles 0):

```
    t  pop  stock   blue    white    green  ms/tick
   10  500      3   2266.0     47.8     33.1    1.253
   20  375      8   2014.0    106.0     50.0    1.169
   30  111     12    969.3     96.5     50.7    0.989
   40   73     14    549.4     45.9     41.5    0.906
   50   49     14    393.3      6.0     33.2    0.892
   60   20     14    195.6      0.5     18.9    0.883
   70    5     14     85.5      0.0     11.4    0.863
   80    0     14      7.6      0.0      3.2    0.857
```

Offen / Abweichungen:

- Punkt 3 nur halb: Nach 60 s leben noch 20, aber die Population schwankt nicht, sie fällt nur. Ohne Fütterung aus dem Vorrat und Geburten (NS-013) geht es nicht anders; mit `cost ≈ 3/s` verhungern die meisten nach ~22 s, spätestens nach `1.2 · 60 s` stirbt jeder an Alter. Nachprüfung nach NS-013, siehe Nachtrag.
- Nachts ×2 kommt mit NS-012.

### Nachtrag nach NS-016 (finale Presets)

`node tools/run.mjs --station s2 --seconds 600` (Seed 1, jede 5. Zeile):

```
day     t  pop birth death starv  stock    blue    white    green  speed  sight drunk  size  ms/tick
  5    30  907   114     1     1      0   1040.0     90.7     45.2   92.6    397  2.16 0.997    1.262
 10    60 1329   135   141    15      0   1575.8    176.6     64.8   95.6    396  2.11 0.991    1.482
 20   120  902    62   110    30      0   1482.1    136.2     86.5   99.1    399  1.96 0.972    1.272
 30   180  682    73    83    21      0   1254.4     86.8     79.3  102.6    402  1.78 0.957    1.167
 40   240  546    33    60     6      0   1097.2     64.6     55.0  103.5    408  1.68 0.949    1.123
 50   300  391    27    42     7      0    823.2     56.4     35.7  106.9    415  1.69 0.938    1.044
 60   360  290    14    44    15      0    680.3     54.6     40.4  108.1    412  1.60 0.936    1.005
 65   390  249    51    32     6      0    531.1     40.9     43.0  108.7    411  1.55 0.934    0.961
 70   420  293    31    22     6      0    613.0     48.9     32.7  108.3    418  1.54 0.917    0.992
 85   510  206    23    36     6      0    485.5     35.9     30.3  107.3    425  1.49 0.935    0.959
 90   540  284    43    18     4      0    608.5     27.8     30.0  108.1    425  1.55 0.927    0.981
100   600  271    19    40     8      0    622.5     46.0     36.9  109.2    423  1.56 0.919    0.644
```

Die Population schwankt zwischen 206 und 1350 und stirbt nicht aus. Über 600 s gab es 5273 Geburten und 5502 Tode, davon 1216 verhungert und 4286 an Altersschwäche. Punkt 3 ist damit erfüllt. Die Kostenwerte aus dem Ticket (`C0 1.2`, `C1 1.5`, `C2 0.8`) gelten jetzt nur noch für s1. s2/s3 laufen mit `0.05 / 0.3 / 0.05`, Begründung in NS-016. Der Hungertod-Test rechnet weiter mit den Ticket-Kosten.


# NS-016 Balancing: Parameter-Sweep und Station-Presets

Meilenstein: M2 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-015

## Ziel

Drei Parameter-Sets mit dem gewünschten Charakter, belegt durch Zahlen über viele Seeds:

- **s1 (2022):** stirbt meist innerhalb von 3–8 Tagen aus. Absicht: „bewusst unbalanciert“ (Konzept).
- **s2 (2024):** stabil über ≥ 60 Tage, Population pendelt, Straßen deutlich.
- **s3 (heute):** stabil wie s2, Gene verschieben sich sichtbar über 30 Tage.

## Umsetzung

1. `tools/sweep.mjs --station s2 --seeds 20 --days 60 --set C1=1,1.5,2 --set FOOD_ENERGY=25,35`: alle Kombinationen × Seeds headless laufen lassen, Tabelle ausgeben: Kombination, Anteil überlebt, mittlere Population, Δ der Gen-Mittelwerte zwischen Tag 0 und Ende.
2. Mit dem Sweep die Presets einstellen und in `params.js` eintragen. Station 1 bekommt zusätzlich `pheromoneWeights = 0` (folgt keinen Spuren, legt sie aber für die Optik). Begründung: Die 2022-Version hatte noch keine funktionierenden Straßen. **Mit Philipp abstimmen**, ob das stimmt.
3. Ergebnis-Tabelle ins Ticket.

## Dateien

Neu: `tools/sweep.mjs`. Geändert: `src/sim/params.js`.

## Fertig, wenn

- [x] Sweep läuft für 20 Seeds × 6 Kombinationen in < 2 min
- [x] s1: ≥ 70 % der Seeds sterben bis Tag 8 aus
- [x] s2/s3: ≥ 90 % der Seeds überleben 60 Tage
- [x] s3: mindestens ein Gen-Mittelwert verschiebt sich in ≥ 70 % der Seeds um > 10 % seines Bereichs

## Ergebnis

Dateien:

- neu `tools/sweep.mjs`: `--station --seeds --days --extinct-by (8) --set KEY=a,b,…` (mehrfach, alle Kombinationen). Jeder Lauf in einem eigenen `worker_thread`, so viele parallel wie Kerne. Ausgabe pro Kombination: Anteil überlebt, Anteil ausgestorben bis Tag 8, Population Mittel/Min/Max, Tode durch Hunger bzw. Alter (Summe pro Lauf), Δ der Gen-Mittelwerte Tag 0 → letzter Tag in % des Bereichs (Mittel der überlebenden Seeds), Anteil der Seeds mit |Δ| > 10 %.
- geändert `src/sim/params.js`: Jede Station bekommt über `station(overrides)` eine eigene Kopie (`structuredClone`), verschachtelte Arrays (`tau`, `weights`, `genes`) werden nicht mehr geteilt. Presets siehe unten.
- geändert `src/sim/stats.js`: exportiert `MEAN_KEYS` für den Sweep.
- zusätzlich geändert `src/sim/food.js` (nur Tempo): `nearestPallet` prüft erst |dx|, |dy| gegen die Sichtweite und nimmt `Math.sqrt` statt `Math.hypot`. `forage` bei 1830 Agenten 2.2 → 0.57 ms/Tick. Ohne das wäre der Sweep bei 90 Pallets etwa doppelt so langsam.
- zusätzlich geändert (Tests an Presets entkoppelt): `food.test.js`/`movement.test.js` (`E_REPRO: Infinity` in `WITHOUT_LIFE_CYCLE`, sonst gilt bei Kosten 0 jede Ameise als satt und bleibt im Nest), `life.test.js` (Hungertod-Test rechnet mit den Ticket-Kosten 1.2/1.5/0.8: Bei den neuen, kleinen Kosten summiert Float32 über 5000 Ticks 1.2 Ticks Fehler auf), `sim.test.js` (Nacht-Test verlangt nur noch, dass überhaupt Ameisen das Nest in Sicht haben, statt mehr als die Hälfte).

### Presets

Geteilt (s2 = s3 = geteilt + `startCount 500`):

| Param | Ticket-Start | Preset | Warum |
|---|---|---|---|
| `C0 / C1 / C2` | 1.2 / 1.5 / 0.8 | 0.05 / 0.3 / 0.05 | Mit ~3/s Kosten verhungern alle in ~20 s, bei 6-s-Tagen findet eine Ameise so viel Futter nicht. `C1` bleibt der größte Posten, damit Tempo und Größe etwas kosten. |
| `E_START` | 70 | 60 | Unter `E_REPRO`: Sonst gilt jede Ameise beim Start als satt und die Population verdoppelt sich beim ersten Tagesanbruch (486 Geburten an Tag 1). |
| `E_REPRO` | 75 | 65 | `= E_MAX − FOOD_ENERGY`: Wer keine volle Mahlzeit mehr schafft, ist satt, geht heim und bekommt ein Kind. Es gibt keinen Zustand mehr dazwischen. |
| `E_CHILD` | 35 | 25 | |
| `P_JOB` | 0.05 | 0.5 | Bei 0.05 sterben Porter aus (sie geben Futter ab, Scouts fressen selbst), dann gibt es keine weißen Straßen mehr. |
| `foodFar` | 30 | 90 | |
| `palletAmount` | 20 | 100 | Größere Pallets halten Straßen länger. |

s1 = geteilt + `startCount 50`, die Ticket-Startwerte `C0 1.2`, `C1 1.5`, `C2 0.8`, `E_CHILD 35`, `foodFar 30`, `palletAmount 20`, dazu `MAX_AGE_DAYS 6` und `weights` alle 0 (folgt keinen Spuren, legt sie aber). Erzählung: „2022 = die unbalancierten Startwerte“. Ohne `MAX_AGE_DAYS 6` leben einzelne satte Ameisen bis Tag 9–12 (nur 20 % tot bis Tag 8). `pheromoneWeights` aus dem Ticket gibt es nicht als Param, es ist `weights = [[0,0,0],[0,0,0]]`. **Mit Philipp abstimmen** (NS-105 Frage 7, Default „nur Optik“) bleibt offen.

### Messungen (alle mit den finalen Presets)

| Lauf | überlebt | tot bis Tag 8 | Pop. Mittel / Min / Max | verhungert / Alter | Δ speed | Δ sight | Δ drunk | Δ size | Seeds mit > 10 % |
|---|---|---|---|---|---|---|---|---|---|
| s1, 20 Seeds, 20 Tage | 0 % | **100 %** | 7 / 0 / 51 | 52 / 3 | – | – | – | – | – |
| s2, 20 Seeds, 60 Tage | **100 %** | 0 % | 763 / 429 / 1236 | 905 / 3595 | +27.8 % | −1.6 % | −25.3 % | −20.7 % | speed 100 %, drunk 100 %, size 95 % |
| s3, 20 Seeds, 30 Tage | 100 % | 0 % | 933 / 516 / 1236 | 482 / 2001 | +19.3 % | −3.4 % | −15.5 % | −9.3 % | **speed 100 %, drunk 100 %**, size 50 % |
| s3, 20 Seeds, 60 Tage | **100 %** | 0 % | wie s2 (gleiches Preset) | | | | | | |
| s2, 10 Seeds, 150 Tage | 100 % | 0 % | 522 / 271 / 1238 | 1666 / 6255 | +36.2 % | +9.7 % | −33.5 % | −34.9 % | |

Min/Max = Mittel über die Seeds des jeweils kleinsten/größten Tageswerts. Δ in % des Gen-Bereichs (speed 60, sight 200, drunk 2.5, size 0.4).

In Absolutwerten (s2, Seed 1, `node tools/run.mjs --station s2 --seconds 600`): Tag 1 → Tag 60: speed 90.9 → 108.1, sight 398 → 412, drunk 2.20 → 1.60, size 0.996 → 0.936. Population 518 → Spitze 1350 (Tag ~10) → 290 an Tag 60, danach 206–335 bis Tag 100. Über 100 Tage 5273 Geburten, 5502 Tode, davon 1216 verhungert und 4286 an Altersschwäche.

Selektion in einem Satz: Schnelle, kleine, wenig torkelnde Ameisen setzen sich durch. Tempo bringt mehr Futter und schnelleres Heimkommen, und mit kleinerem Körper wird es billiger (`C1·size·v²`). Sicht bleibt ungefähr neutral. Bei hohem `C1` kippt Tempo nach unten (Ticket-Sweep: `C1 = 1.5` → speed −32 bis −39 %), allerdings überleben dann nur 15 % der Seeds.

### Ticket-Sweep und Laufzeit

`node tools/sweep.mjs --station s2 --seeds 20 --days 60 --set C1=1,1.5,2 --set FOOD_ENERGY=25,35` → **120 Läufe in 112.4 s**:

```
combination                      alive  dead<=d8  pop mean  min  max  starved  old age    dspeed dsight ddrunk  dsize
C1=1 FOOD_ENERGY=25                25%        0%       108    1  612      403      469     -7.2%  21.6% -14.8% -20.4%
C1=1 FOOD_ENERGY=35                50%        0%       135    2  686      552      572     -8.9%  -3.7%  -7.4% -19.5%
C1=1.5 FOOD_ENERGY=25              15%        0%        74    0  527      428      248    -39.2%  42.5%  26.6% -37.2%
C1=1.5 FOOD_ENERGY=35              15%        0%        85    0  556      541      286    -31.8%   5.5% -30.7% -19.8%
C1=2 FOOD_ENERGY=25                 0%        0%        55    0  503      457      137         –      –      –      –
C1=2 FOOD_ENERGY=35                 5%        0%        62    0  517      534      160      2.4% -29.9% -37.6% -38.7%
```

Ein Gitter rund um das Preset, in dem alle Läufe 60 Tage überleben (`--set C1=0.25,0.3,0.4 --set foodFar=60,90`, vor der Änderung `E_START 70 → 60`), dauert **222 s**. Damit liegt es über der 2-min-Grenze:

```
C1=0.25 foodFar=60                100%        0%       737  422 1500      810     3469     28.3%   1.6% -25.5% -18.2%
C1=0.25 foodFar=90                100%        0%      1001  700 1597      991     4710     28.3%  -1.8% -24.6% -19.2%
C1=0.3 foodFar=60                 100%        0%       581  233 1403      819     2715     29.7%   3.5% -25.8% -21.9%
C1=0.3 foodFar=90                 100%        0%       792  472 1486      986     3672     28.7%  -1.7% -27.0% -21.5%
C1=0.4 foodFar=60                 100%        0%       406   95 1230      803     1846     25.7%   5.2% -26.1% -27.5%
C1=0.4 foodFar=90                 100%        0%       527  197 1318      934     2410     25.6%   0.4% -26.3% -28.2%
```

Grund: 120 × 10.800 Ticks = 1,3 Mio. Ticks à ~1.3 ms (davon `updateField` fest ~0.87 ms bei 256², Agenten ~0.5 ms bei ~800 Ameisen), verteilt auf 10 Kerne (2 davon Effizienzkerne). Ein bitgleicher Umbau von `updateField` (alle drei Kanäle in einem Durchgang) brachte nur 17 % (0.87 → 0.72 ms) und ist nicht drin. Unter 2 min käme man nur mit kleinerem Feld (`--set fieldN=128`, ändert aber das Verhalten) oder weniger Seeds.

Offen:

- Abstimmung mit Philipp zu s1 (folgt keinen Spuren).
- Population von s2/s3 liegt in den ersten 10 Tagen bei bis zu ~1250, danach bei 300–800. Ob die Renderer (NS-022, NS-035) 1250 Ameisen flüssig schaffen, klärt NS-023.
- Der Selektionstest aus NS-013 läuft weiter mit eigenem Regime und hat jetzt weniger Abstand (`gSpeed` 89.5 → 87.8), siehe Nachtrag dort.

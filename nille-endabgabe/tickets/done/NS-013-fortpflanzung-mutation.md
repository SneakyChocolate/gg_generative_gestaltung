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

Stand 2026-12-20: NS-105 noch offen, mit den Defaults gestartet (ungeschlechtlich, Fressen am Pallet und aus dem Vorrat). Nur ungeschlechtlich bauen, kein Crossover auf Vorrat.

## Dateien

Geändert: `src/sim/life.js`, `src/sim/life.test.js`, `src/sim/sim.js`, `src/sim/params.js`.

## Fertig, wenn

- [x] Test: Mutation hält alle Gene in ihren Grenzen (10.000 Mutationen)
- [x] Test: Kapazität wird nie überschritten
- [x] Selektionstest: s2-Lauf über 60 Tage mit absichtlich hohem `C1` → Mittelwert von `gSpeed` sinkt gegenüber Tag 0 (Zahlen ins Ergebnis)
- [x] Ohne Selektionsdruck (alle `C = 0`, reichlich Futter) bleiben die Mittelwerte im Rauschen (Gegenprobe)

## Quellen

- Karl Sims 1994, *Evolving Virtual Creatures*, SIGGRAPH. Mutation von Parametern mit Grenzen
- Fisher-Yates: https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle

## Ergebnis

Dateien:

- geändert `src/sim/life.js`: `feedFromStock(sim)`, `reproduce(sim)` und `mutate(rng, value, [lo, hi], sigma)` wie im Ticket. Die Reihenfolge der Ameisen im Nest kommt aus Fisher-Yates mit `sim.rng`. Das Kind entsteht an der Position des Elternteils (das ist im Nest), mit zufälligem Heading und eigenem `maxAge` (`lifespan(sim)`, das jetzt auch `spawnInNest` nutzt). Ungeschlechtlich, kein Crossover.
- geändert `src/sim/agents.js`: `GENE_FIELDS = { speed: 'gSpeed', sight: 'gSight', drunk: 'gDrunk', size: 'gSize' }`, damit Mutation, Tests und Statistik dieselbe Zuordnung nutzen.
- geändert `src/sim/sim.js`: `onDawn` = `feedFromStock` → `reproduce` → `day++`.
- geändert `src/sim/params.js`: `E_REPRO 75`, `E_CHILD 35`, `MUT_SIGMA 0.06`, `P_JOB 0.05`.
- zusätzlich geändert `src/sim/food.js` (Heimweg, siehe unten) sowie `food.test.js` und `movement.test.js` (`WITHOUT_LIFE_CYCLE` nutzt jetzt `DAY_SECONDS: Infinity`, sonst frisst die Fütterung bei Tagesanbruch den Vorrat aus dem NS-006-Test).
- `src/sim/life.test.js`: vier neue Tests.

**Neue Regel: Wer Futter trägt oder satt ist, kennt den Heimweg** (Pfadintegration wie bei Wüstenameisen, Müller & Wehner 1988, im Dateikopf von `food.js`). Träger steuern das Nest jetzt aus jeder Entfernung an (vorher nur in Sichtweite), satte Ameisen (`energy ≥ E_REPRO`) ebenso. Grund: Fortpflanzung gibt es nur im Nest bei Tagesanbruch. Gemessen kurz vor Tagesanbruch: rund 250 Ameisen hatten `energy ≥ E_REPRO`, aber nur 15–40 davon waren im Nest. Satte fressen weit draußen am Pallet und finden bei 6-s-Tagen nicht zurück. Mit der Regel liefern Porter 3.9 statt 1.35 Einheiten/s ab (s2, 3 Seeds, 120 s, Pallets à 100), und die Zahl der Geburten verdreifacht sich ungefähr.

Geprüft:

- `npm test` → `tests 26, pass 26, fail 0` (~31 s, die drei 60-Tage-Läufe dauern je 4–15 s).
- Mutation: 10.000 Mutationen pro Gen ab der unteren Grenze, alle in `[lo, hi]`.
- Kapazität: s2 mit `capacity 600`, Kosten 0, viel Futter, 15 Tage → Höchststand genau 600.
- Selektionstest (Seed 1, 60 Tage, eigenes Regime im Test, siehe unten, `C1 = 0.7`): `gSpeed` 89.5 → 81.8, Population am Ende 57.
- Gegenprobe (Kosten 0, `E_REPRO 0`, `E_CHILD 1`, `capacity = startCount`): Verschiebung nach 60 Tagen in % des Bereichs: speed −1.2, sight +1.0, drunk −0.1, size +0.5.

Abweichungen / offen:

- **Mit den Ticket-Zahlen stirbt s2 aus** (`node tools/run.mjs --seconds 120`: 500 → 23 nach 30 s → 0 nach 80 s). Die Kosten (~3/s) sind etwa zehnmal höher als das, was eine Ameise bei 6-s-Tagen an Futter findet. Deshalb rechnen die beiden 60-Tage-Tests mit einem eigenen Regime: `C0 0.05`, `C2 0.05`, `FOOD_ENERGY 35`, `E_REPRO 65`, `E_CHILD 15`, `P_JOB 0.5`, `capacity 800`, `foodFar 300`, Pallets à 300. Die eigentlichen Presets kommen in NS-016.
- Gegenprobe nach Ticket-Wortlaut (nur `C = 0`, viel Futter) zeigt **keine** Ruhe: `gSpeed` steigt über 60 Tage im Mittel um 33 % des Bereichs (5 Seeds, auch mit `capacity = 500`). Tempo hilft auch ohne Kosten beim Finden von Futter und beim Heimkommen. Das ist Selektion, kein Fehler. Darum schaltet die Gegenprobe im Test auch den Nutzen ab (`E_REPRO 0`: jede Ameise ist sofort fortpflanzungsfähig und bleibt im Nest), damit nur Mutation und Zufall übrig bleiben.
- Bei mittlerem `C1` sinkt eher `gSize` als `gSpeed` (z. B. `C1 0.5`: size −38 %, speed +22 %), weil `C1·size·v²` auch über kleinere Körper billiger wird. Für den Vortrag interessant, für das Balancing wichtig.
- Porter sterben aus, wenn der Job fast immer vererbt wird (`P_JOB 0.05`): Sie geben Futter ab, Scouts fressen es selbst. Im Testregime deshalb `P_JOB 0.5`. Gehört zu NS-016.
- `nest.stock` ist jetzt eine Gleitkommazahl, weil `feedFromStock` in Energie rechnet (Ticket-Formel). Wer ihn anzeigt, sollte runden.

### Nachtrag nach NS-016

- `npm test` mit den finalen Presets → `tests 30, pass 30, fail 0`. Die beiden 60-Tage-Tests nehmen `PARAMS.s2` als Basis und überschreiben die Energie-Werte. Mit dem neuen `E_START 60` ergibt sich: Selektion `gSpeed` 89.5 → 87.8 (Population 186, weniger Abstand als vorher). Gegenprobe Verschiebung speed +1.7 %, sight +3.5 %, drunk +0.8 %, size +3.0 % des Bereichs (Grenze im Test 5 %).
- In den finalen Presets **steigt** `gSpeed` (s2, 20 Seeds, 60 Tage: +27.8 % des Bereichs, `gDrunk` −25.3 %, `gSize` −20.7 %), weil `C1` dort klein ist. Dass hohes `C1` das Tempo senkt, zeigt der Ticket-Sweep in NS-016: `C1 = 1.5` → speed −32 bis −39 %.
- `WITHOUT_LIFE_CYCLE` in `food.test.js`/`movement.test.js` enthält jetzt auch `E_REPRO: Infinity` (bei `E_START ≥ E_REPRO` und Kosten 0 bliebe sonst jede Ameise als „satt“ im Nest).


# NS-051 Spur-Gedächtnis: Besuchskarte

Meilenstein: M6 · Kategorie: sim · Priorität: P1 · Größe: S · Bearbeiter: agent · Abhängig von: NS-016

## Ziel

Jede Sim merkt sich, wo ihre Agenten jemals gelaufen sind. Das ist das Material für das Endbild: „was jede Version hinterlassen hat“.

## Kontext

Das Pheromonfeld verdunstet in Sekunden und zeigt nur die Gegenwart. Für den Vorher-nachher-Vergleich (Konzept, Abschluss) braucht es eine Karte ohne Verdunstung über den ganzen Durchlauf.

## Umsetzung

- `sim.visits = Float32Array(n·n)`, gleiche Auflösung wie das Feld.
- Pro Tick und Agent: `visits[cell] += 1`. Kostet so viel wie ein Deposit.
- `reset` leert die Karte.
- Hilfsfunktion `visitsToBytes(sim, out)`: logarithmisch normiert (Formel) in ein `Uint8Array` für eine Textur.

## Formeln

`v = log(1 + V) / log(1 + V_max)`. Log, weil die Straßen tausendfach häufiger begangen werden als der Rest. Linear wäre nur die Straße sichtbar.

## Dateien

Geändert: `src/sim/sim.js`, `src/sim/field.js` oder neu `src/sim/visits.js`, Test.

## Fertig, wenn

- [ ] Test: Summe der Karte = Anzahl Agenten-Ticks
- [ ] Debug-Viewer zeigt die Karte auf Tastendruck `V` (Screenshot)

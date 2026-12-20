# NS-071 Spinne als Räuber (optional)

Meilenstein: optional · Kategorie: sim + render-s3 · Priorität: P2 (P1, falls NS-101 „Punkt zählt“ ergibt) · Größe: L · Bearbeiter: agent · Abhängig von: NS-101, NS-037

## Ziel

Eine Spinne jagt in Station 3, Ameisen fliehen. Deckt den Bewertungspunkt „Fluchtverhalten / Jagdverhalten“ ab.

## Kontext

Entscheidung vom 2026-12-19: **kein Räuber**, Selektion nur über Futter und Hunger. Die Bewertung nennt aber „Fluchtverhalten vor Raubfischen / Jagdverhalten“ als 1 von 5 Punkten (vermutlich aus HA5 kopiert). Nur umsetzen, wenn NS-101 ergibt, dass der Punkt zählt.
Vorbild aus HA5 (`../../ha5/`, `../../ha5/zig-implementation.md`): vorausschauende Jagd auf die nächste Beute, Räuber schneller, aber weniger wendig. `spiderGeometry()` gibt es in `../mockups/shared.js`.

## Umsetzung (Skizze, vor Start verfeinern)

- Sim: ein Räuber-Agent in s3 (eigene kleine Struktur, nicht in `agents`), Pursuit (Reynolds) auf die nächste Ameise in Sichtweite, Fressradius, Abklingzeit.
- Ameisen: Flucht (Reynolds Flee/Evade), wenn Spinne in `gSight`, überlagert alle anderen Ziele. Gefressen = Tod, zählt in `deaths`.
- Neues Gen-Thema: Sicht lohnt sich jetzt doppelt → Selektion wird interessanter.
- Render: Spinne als Modell mit Laufanimation (8 Beine, Gang: abwechselnde Vierergruppen).
- Konzept-Regel: „Rot = Gefahr“.

## Quellen

- Reynolds 1999: Pursuit, Evasion, Flee

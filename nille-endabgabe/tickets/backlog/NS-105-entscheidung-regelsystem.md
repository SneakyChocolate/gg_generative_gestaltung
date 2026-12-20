# NS-105 Entscheidung: Regelsystem festlegen

Meilenstein: M1 · Kategorie: entscheidung · Priorität: P0 · Größe: S · Bearbeiter: mensch (mit Claude) · Abhängig von: NS-102, NS-103 · Vor: NS-006, NS-011, NS-013

## Ziel

Die offenen Regelfragen sind entschieden, bevor Agents sie bauen. Die Regel muss in einem Satz erklärbar sein.

## Fragen (Default in Klammern)

1. Tragen nur Porter Futter, Scouts markieren nur? (ja, wie im Original)
2. Fressen Ameisen direkt am Pallet, aus dem Nest-Vorrat bei Tagesanbruch oder beides? (beides)
3. Kostenmodell `C0·size^0.75 + C1·size·v² + C2·sight` ok? (ja)
4. Gene: `speed`, `sight`, `drunk`, `size`, `job`. Fehlt etwas? Konzept nennt noch „Spurstärke“ und „Neugier“. (nein, so lassen: weniger ist lesbarer)
5. Fortpflanzung ungeschlechtlich oder mit zwei Eltern? (ungeschlechtlich)
6. Altersgrenze ~10 Tage? (ja, sonst keine Generationen)
7. Station 1: folgt sie Pheromonen, oder legt sie sie nur zur Optik? (nur Optik)
8. Station 1 und 2: Originallogik nachbauen oder nur stilistisch zitieren? (dieselbe neue Sim, andere Parameter, Original nur als Stil)

## Ergebnis

Antworten hier eintragen, betroffene Tickets anpassen (⚠ entfernen), Konzept-Abschnitt „Regelsystem“ aktualisieren.

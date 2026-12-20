# Ticket-System

## Status = Ordner

```
backlog/   geplant
doing/     in Arbeit (max. 2 gleichzeitig)
done/      reviewed und abgenommen
```

Ticket verschieben = Status ändern: `git mv tickets/backlog/NS-004-*.md tickets/doing/`

## Kopfzeile jedes Tickets

```
Meilenstein: M1 · Kategorie: sim · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-002
```

| Feld | Werte |
|---|---|
| Kategorie | `infra`, `sim`, `render-s1`, `render-s2`, `render-s3`, `director`, `look`, `recherche`, `entscheidung`, `doku` |
| Priorität | **P0** ohne geht die Abgabe nicht · **P1** macht die Note · **P2** schön, wenn Zeit ist |
| Größe | **S** < 1 h · **M** ein Nachmittag · **L** mehrere Tage (dann besser teilen) |
| Bearbeiter | `agent` (Claude/Subagent) · `mensch` (du: lesen, entscheiden, fotografieren, mailen) |

⚠ in der Übersicht = enthält eine offene Entscheidung, die vor dem Start fallen muss.

## Nummern

| Bereich | Meilenstein |
|---|---|
| NS-001–010 | M1 Fundament |
| NS-011–019 | M2 Regelsystem + Station 1 |
| NS-021–026 | M3 Station 2 + Performance-Gate |
| NS-031–039 | M4 Station 3 Rohbau |
| NS-041–046 | M5 Look + Dramaturgie |
| NS-051–054 | M6 Abschluss |
| NS-061–062 | M7 Abgabe |
| NS-071+ | optional |
| NS-101+ | Mensch: Recherche, Entscheidungen, Fotos, Vortrag |

## Ablauf mit Subagent

1. Ticket nach `doing/` verschieben, offene Entscheidungen (⚠) vorher klären und ins Ticket schreiben.
2. Agent starten mit: *„Lies `nille-endabgabe/tickets/CONTEXT.md` und `nille-endabgabe/tickets/doing/NS-XXX-….md`. Setze das Ticket um, prüfe alle Punkte unter ‚Fertig, wenn‘, und hänge einen Abschnitt ‚Ergebnis‘ an.“*
3. Review: Ergebnis lesen, Video/Screenshot ansehen, Diff prüfen.
4. Abgenommen → `done/`. Nicht abgenommen → Notiz ins Ticket, nochmal.

Tickets ohne gegenseitige Abhängigkeit können parallel an Subagents gehen. In [BOARD.md](BOARD.md) stehen die Abhängigkeiten.

## Neues Ticket

Vorlage: [TEMPLATE.md](TEMPLATE.md). Klein halten: ein sichtbares Ergebnis pro Ticket.

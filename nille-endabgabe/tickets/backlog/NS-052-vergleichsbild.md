# NS-052 Vergleichsbild am Ende

Meilenstein: M6 · Kategorie: director · Priorität: P1 · Größe: M · Bearbeiter: agent · Abhängig von: NS-051, NS-106 · ⚠ NS-106

## Ziel

Am Ende der Fahrt sieht man alle drei Stationen nebeneinander von oben, jede zeigt, was sie hinterlassen hat: Spuren und die Endverteilung der Gene. Vorher und nachher auf einen Blick.

## Kontext

Konzept, Abschluss: „Nach den drei Stationen fährt die Kamera hoch und zeigt alle drei Stationen nebeneinander von oben. Zu sehen ist, was jede Version hinterlassen hat: Bewegungs- bzw. Pheromonspuren und die Endverteilung der Stats.“
**Wie das genau aussieht, ist offen** und wird in NS-106 von Philipp entschieden. Dieses Ticket erst starten, wenn dort eine Skizze oder Beschreibung steht. Der Default unten ist ein Vorschlag.

## Umsetzung (Default-Vorschlag)

- Beim Anfahren des letzten Keyframes blendet über 2 s auf jeder Station die Besuchskarte (NS-051) ein, im Stil der Station:
  - S1: dunkelgrüne Kreise-Dichte auf grünem Grund
  - S2: weiß-blaue Heatmap
  - S3: Pfade im Boden kräftiger (`uTrail` auf Besuchskarte umschalten)
- Unter jeder Station ein kleines Histogramm pro Gen (aus `stats.histogram`), als flaches Panel im Stil von Station 1, damit sich die Verteilungen vergleichen lassen.
- Die Agenten laufen weiter, werden aber halb transparent.

## Dateien

Neu: `src/director/finale.js`. Geändert: Renderer der Stationen (Umschalter Karte/Feld).

## Fertig, wenn

- [ ] Bild von oben: alle drei Hinterlassenschaften lesbar ohne Erklärung (Test: jemand, der das Projekt nicht kennt)
- [ ] Zwei Seeds nebeneinander: sichtbar verschiedene Endbilder

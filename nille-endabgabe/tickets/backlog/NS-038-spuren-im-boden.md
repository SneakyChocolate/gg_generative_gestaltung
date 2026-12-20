# NS-038 Pheromonspuren im Boden

Meilenstein: M4 · Kategorie: look · Priorität: P1 · Größe: M · Bearbeiter: agent · Abhängig von: NS-032, NS-021

## Ziel

Die Straßen aus Station 2 gibt es auch in Station 3, aber realistisch: als dunklere, festgetretene Pfade im Erdboden, nicht als bunte Farbe.

## Kontext

Echte Pheromone sind unsichtbar. Echte Ameisenstraßen sieht man aber trotzdem, weil der Boden dort festgetreten und blank ist. Das ist die Übersetzung der Pheromonkreise von 2022 in „echte Welt“ (Konzept: „aus den Pheromon-Kreisen werden echte Spuren auf der Erde“).
Hook und Uniform `uTrail` sind in NS-032 vorbereitet. Die Feld-Textur-Umrechnung gibt es in NS-021.

## Umsetzung

- Eigene `DataTexture` aus dem s3-Feld (weiß + blau summiert, grün getrennt), `LinearFilter`, Update höchstens 10× pro Sekunde (Spuren ändern sich langsam).
- Im Fragment-Shader des Bodens: Weltposition → UV der Station, `t = smoothstep(0.05, 0.6, trail)`:
  - `diffuseColor.rgb *= 1.0 − 0.35·t` (dunkler, feucht)
  - `roughnessFactor *= 1.0 − 0.25·t` (etwas glänzender)
- Grüne Futtermarke: Optik offen. Default: unsichtbar.
- Optional (P2): stilisierte Variante als Umschalter `?trails=stylized` mit Farbe wie Station 2, um beide Versionen zu vergleichen.

## Dateien

Geändert: `src/render/station3/soilMaterial.js`, `src/render/station3/index.js`.

## Fertig, wenn

- [ ] Nach ~1 min sind Pfade zwischen Nest und Futter im Boden sichtbar
- [ ] Pfade liegen exakt unter den laufenden Ameisen (Ausrichtung geprüft)
- [ ] Screenshot vorher/nachher

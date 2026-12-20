# NS-110 Quellen: Terrain-Noise und Poisson-Disk

Meilenstein: M3 · Kategorie: recherche · Priorität: P2 · Größe: S · Bearbeiter: mensch · Abhängig von: – · Vor: NS-031, NS-033

## Quellen

- Inigo Quilez, *Domain Warping*: https://iquilezles.org/articles/warp/
- Inigo Quilez, *fBM*: https://iquilezles.org/articles/fbm/
- Robert Bridson 2007, *Fast Poisson Disk Sampling in Arbitrary Dimensions*, SIGGRAPH Sketches (1 Seite)

## Worauf achten

- Domain Warping: welche Offsets und Stärken ergeben „organisch“ statt „verschmiert“?
- Bridson: Warum ist die Verteilung natürlicher als reiner Zufall? (Gut für den Vortrag: Zufall vs. Regel)

Kurz, beides ist in ha5 schon einmal benutzt worden (`ha5/noise.js`).

## Ergebnis

Notiz nach `ressources/papers/terrain-poisson.md`.

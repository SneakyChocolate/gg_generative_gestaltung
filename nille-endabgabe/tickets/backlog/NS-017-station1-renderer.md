# NS-017 Station 1 (2022): nur Kreise

Meilenstein: M2 · Kategorie: render-s1 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-009, NS-016

## Ziel

Station 1 sieht aus wie die erste JS-Version von 2022: flach, Kreise, grün. Gezeichnet aus der echten Sim-Instanz `s1`.

## Kontext

Kein Code, keine Screenshots von 2022 erhalten. Nachbau nach Beschreibung (Konzept, Station 1):

- Hintergrund grün, darüber ein sehr dezentes Raster in etwas dunklerem Grün
- Nest: Kreis mit Rand in der Mitte (früher ein Smiley, bewusst weggelassen)
- Stants: Kreise mit Rand, ~50
- Pheromone: transparente Kreise, die mit der Zeit kleiner und durchsichtiger werden
- Kein Licht, kein Effekt. Optional ein Ruckeln als Zitat des damaligen Laggens
Erste Annäherung existiert in `../demo.html` (`drawS1`). Farben dort sind ein guter Start.

## Umsetzung

- Canvas 2D 1024×1024 → `CanvasTexture` auf Plane 30×30, `MeshBasicMaterial({ toneMapped: false })`.
- Pheromon-Kreise sind **nur Darstellung**: Der Renderer merkt sich alle 0.25 s die Agenten-Positionen als Kreise mit `life = 1`, die in ~3 s auf 0 gehen (Radius `3 + life·9` px, Alpha `life·0.35`). Das Grid der Sim wird hier nicht gezeichnet, weil 2022 so aussah.
- Textur-Update nur alle 3 Frames (~40 fps bei 120 Hz) als leichtes Ruckeln. Wert `JITTER_EVERY` am Dateikopf.
- Positionen zwischen zwei Sim-Ticks nicht interpolieren (Absicht, Zitat).

## Dateien

Neu: `src/render/station1.js`. Geändert: `src/main.js`.

## Fertig, wenn

- [ ] Station 1 zeigt Nest, Pallets, Kreise, verblassende Pheromon-Kreise
- [ ] Population stirbt typischerweise aus, danach Neustart der s1-Sim nach 3 s (nur Station 1)
- [ ] Screenshot ins Ergebnis, Vergleich mit `../demo.html`

# NS-021 Station 2 (2024): Pheromonfeld und Raster

Meilenstein: M3 · Kategorie: render-s2 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-009, NS-016

## Ziel

Der Boden von Station 2 zeigt das Pheromonfeld der s2-Sim live: blaue Suchspuren, weiße Heimwege, grüne Futtermarken, darüber das Chunk-Raster. Die Straßen sind die Hauptsache in diesem Bild.

## Kontext

Original: JS-Canvas-Client, der den Zustand vom Java-Server zeichnet. Pheromon-Farben: Blau (suchen), Weiß (heimkehren), Grün (Futter). Chunks 1000×1000 als räumliches Raster, Hinweis auf „Optimierung und Multithreading“.
**Hintergrundfarbe:** im Original-Repo `index.html` nachsehen (https://github.com/SilentNille/natural-selection) und übernehmen. Falls nicht eindeutig: `#1b1f26` aus der Skizze.

## Umsetzung

- `DataTexture(n, n, RGBAFormat, UnsignedByteType)` mit `n = sim.field.n` (256), `magFilter = LinearFilter` für weiche Straßen, `colorSpace = SRGBColorSpace`.
- Jeden Frame (oder jeden Sim-Tick, je nachdem was seltener ist) die Float-Kanäle in RGBA-Bytes umrechnen (Formel), `needsUpdate = true`. 256² = 65k Pixel, in JS < 1 ms.
- Plane 30×30, `MeshBasicMaterial({ map, toneMapped: false })`. Achtung: Sim-y → Textur-v. Ausrichtung mit einem Testpunkt prüfen (Deposit bei `(1500, 1500)` muss vorne rechts liegen, wenn +z Richtung Kamera zeigt).
- Raster: `LineSegments` bei jedem 1000er-Chunk-Rand (5×5 Linien), weiß, `opacity 0.07`, leicht über dem Boden (`y = 0.01`).

## Formeln

Pro Pixel, mit `K = 3`: `s_c = 1 − exp(−K·F_c)`, dann
`rgb = bg + s_blau·(0.27, 0.47, 1.0) + s_weiß·(0.9, 0.9, 0.9) + s_grün·(0.25, 0.75, 0.37)`, auf 1 begrenzen.
`1 − exp(−K·F)` ist eine weiche Sättigung: schwache Spuren bleiben sichtbar, starke brennen nicht aus.

## Dateien

Neu: `src/render/station2.js`. Geändert: `src/main.js`.

## Fertig, wenn

- [ ] Straßen nach ~1 min deutlich sichtbar
- [ ] Ausrichtung stimmt mit der Sim überein (Testpunkt, siehe oben)
- [ ] Update-Kosten gemessen und ins Ergebnis

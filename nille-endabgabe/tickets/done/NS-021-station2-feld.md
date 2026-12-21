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

- [x] Straßen nach ~1 min deutlich sichtbar
- [x] Ausrichtung stimmt mit der Sim überein (Testpunkt, siehe oben)
- [x] Update-Kosten gemessen und ins Ergebnis

## Ergebnis

**Dateien:** neu `src/render/station2.js`, geändert `src/main.js`. Station 2 nutzt jetzt `station2.create`, die graue Fläche entfällt dort. Stationen 1 und 3 behalten den Platzhalter.

**Umsetzung:**
- `DataTexture` 256², `LinearFilter`, sRGB. Plane 30×30, `MeshBasicMaterial({ map, toneMapped: false })`. Die Zeilen werden beim Umrechnen gespiegelt (`n − 1 − gy`), damit Sim-y zu +z passt.
- Hintergrund `rgb(72, 156, 70)`, wörtlich aus dem Original-Client (`natural selection server/src/index.html`, `clear("rgb(72, 156, 70)")`). Das Original war grasgrün, nicht dunkel.
- Formel wie im Ticket, `1 − exp(−3F)` steckt in einer Tabelle mit 1024 Einträgen. Das geht, weil F durch `deposit` in [0, 1] bleibt.
- Die Textur wird nur hochgeladen, wenn sich `sim.clock.tick` geändert hat, also mit 30 Hz statt mit Display-Rate.
- Chunk-Raster: `LineSegments` bei −2000…2000 im 1000er-Schritt, weiß, opacity 0.07, `y = 0.01`.

**Geprüft** (Scratch-Playwright-Skript, das die Module vom Vite-Server lädt, eigener Renderer):
- Ausrichtung: ein Deposit bei (1500, 1500) mit Kamera auf (0, 50, 75) liegt vorne rechts. Stimmt.
- Straßen: Nach 1800 Ticks (60 s) und Draufsicht sind klare weiße und türkise Straßen vom Nest zu den Pallets zu sehen. Dafür waren im Skript Energie, Alter und Nacht abgeschaltet (`C0..C2 = 0`, `DAY_SECONDS = 1e6`).
- Mit der aktuellen Sim läuft es noch nicht: Die NS-011-Arbeit ist im Gange, die Population stirbt in ~70 s aus, und nachts beenden alle die Suche. Im echten App-Video (`tools/record.mjs 65`) sind deshalb nach ~10 s nur Anfänge von Straßen um das Nest zu sehen, danach nichts mehr.
- Kosten: Update pro Tick (Boden + Pallets + 500 Agenten) im Browser im Mittel 0,75 ms, Median 0,70 ms, p95 0,80 ms über 300 Ticks. Allein die Bodenumrechnung kostet in Node 0,55 ms, mit `Math.exp` waren es 2,0 ms. Das fällt 30-mal pro Sekunde an, nicht in jedem Frame.
- `vite build` läuft durch.

**Offen:**
- Straßen in der echten App erst wieder prüfen, wenn die Sim-Balance (NS-011) steht.
- `src/sim/food.js:88` greift auf `process.env.NIGHT` zu. Im Browser wirft das bei Nacht `process is not defined` und hält die Schleife an. Das ist nicht mein Code (paralleler Agent).
- Raster bei opacity 0.07 auf Grün kaum sichtbar, das ist gewollt.

Nachtrag (Review, 2026-12-21): Mit den finalen NS-016-Presets im echten App-Lauf (`?seed=1`, 60 s) geprüft: Straßen bilden sich sternförmig vom Nest, keine Seitenfehler. Offen für NS-046: Bei `foodFar = 90` dominieren die hellgrünen Pallets das Bild.

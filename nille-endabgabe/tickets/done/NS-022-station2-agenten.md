# NS-022 Station 2: Agenten, Nest, Futter

Meilenstein: M3 · Kategorie: render-s2 · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-021

## Ziel

Die Stants der s2-Sim erscheinen als flache Kreise in ihren Job-Farben auf dem Feld, dazu Nest und Pallets.

## Kontext

Original-Farben: Porter `royalblue`, Vision Scout `green`, Speed Scout `palegreen`, Nest `sienna` (Radius 300), Pallets grün. Station 2 soll dichter und strukturierter wirken als Station 1, aber immer noch flach.

## Umsetzung

- `InstancedMesh(CircleGeometry(r, 12), MeshBasicMaterial({ toneMapped: false }), capacity)`, `r` = 14 Sim-Einheiten · S.
- Pro Frame: für `i < count` Matrix (Position, liegend: `rotation.x = −π/2`) und `setColorAt` nach Job. `mesh.count = sim.agents.count`.
- Positionen zwischen zwei Ticks interpolieren: vorherige `x, y` pro Agent merken, nach `id` zuordnen oder einfacher: Interpolation weglassen, wenn es bei 30 Hz Sim nicht ruckelt. Erst ohne probieren.
- Tragende Porter bekommen einen kleinen hellen Punkt (Futter) obendrauf: zweites InstancedMesh, nur für `carrying = 1`.
- Nest: `CircleGeometry` sienna. Pallets: Kreise, Größe ∝ `amount / 20`, leere ausgeblendet.

## Dateien

Geändert: `src/render/station2.js`.

## Fertig, wenn

- [x] 500 Agenten sichtbar in drei Farben, Träger erkennbar
- [x] Ein Draw-Call für alle Agenten (plus einer für Träger), geprüft mit `renderer.info.render.calls`
- [x] Kurzes Video mit `tools/record.mjs` von Station 2

## Ergebnis

**Datei:** `src/render/station2.js`, liegt im selben Renderer wie NS-021.

**Umsetzung:**
- Agenten: `InstancedMesh(CircleGeometry(14·S, 12))`. Die Kreise sind in der Geometrie schon flach gelegt (`rotateX(−π/2)`), pro Instanz kommt nur eine Translation dazu. `setColorAt` nach Job (royalblue, green, palegreen), `count = sim.agents.count`. Die Arrays werden in jedem Update frisch aus `sim.agents` gelesen.
- Träger: zweites `InstancedMesh`, weißer Punkt (r = 6) über jedem Agenten mit `carrying = 1`.
- Nest: gefüllter Kreis in sienna, r = 300. Pallets: ein `InstancedMesh` in `#22ff22` (Farbe und Radius 30 aus `Pallet.java` im Original), skaliert mit `amount / 20`. Leere Pallets kommen nicht in die Instanzliste.
- Ebenen: Boden 0, Raster 0.01, Nest 0.02, Pallets 0.03, Agenten 0.04, Träger 0.05. Bei der Standardkamera gibt es kein sichtbares Z-Fighting.
- Ohne Interpolation: Pro Tick bewegt sich ein Agent höchstens ~0,03 Einheiten, bei r = 0,105. Geruckelt hat im Video nichts, auf echter 120-Hz-Hardware ist es noch nicht geprüft.

**Geprüft:**
- `renderer.info.render.calls` mit Station 2 allein: 4 ohne Agenten (Boden, Raster, Nest, Pallets), 5 mit 500 Agenten ohne Träger, 6 mit 500 Agenten und 101 Trägern. Das heißt: ein Call für alle Agenten, einer für die Träger.
- Draufsicht nach 60 s (Energie und Nacht im Skript aus): 500 Agenten, Jobs 167/177/156, in drei Farben gut zu unterscheiden. Träger sind als blaue Kreise mit weißem Kern erkennbar.
- Video: `node tools/record.mjs 65 …/s2.mp4` von der Haupt-App. Station 2 ist in der Mitte zu sehen, mit Agenten, Nest, Pallets und Spuren. Danach gelöscht.

**Offen:**
- Vision Scouts (`green`) haben auf dem grünen Original-Hintergrund wenig Kontrast. Das ist originalgetreu, sollte aber im Review angeschaut werden.
- Das App-Video zeigt im Moment, dass die WIP-Sim ausstirbt (NS-011) und `process is not defined` wirft (`src/sim/food.js:88`). Wenn das behoben ist, sollte das Video neu aufgenommen werden.

Nachtrag (Review, 2026-12-21): Mit den finalen NS-016-Presets im echten App-Lauf (`?seed=1`, 60 s) geprüft: Straßen bilden sich sternförmig vom Nest, keine Seitenfehler. Offen für NS-046: Bei `foodFar = 90` dominieren die hellgrünen Pallets das Bild.

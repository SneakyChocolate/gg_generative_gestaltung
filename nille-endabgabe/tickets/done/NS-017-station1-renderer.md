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

- [x] Station 1 zeigt Nest, Pallets, Kreise, verblassende Pheromon-Kreise
- [x] Population stirbt typischerweise aus, danach Neustart der s1-Sim nach 3 s (nur Station 1)
- [x] Screenshot ins Ergebnis, Vergleich mit `../demo.html`

## Ergebnis

**Dateien:** neu `src/render/station1.js`, geändert `src/main.js` (Station 1 nutzt `station1.create` statt Placeholder und graue Fläche; `restartExtinctStation1()` setzt die s1-Sim 3 s Sim-Zeit (90 Ticks) nach dem Aussterben mit `seed + 1`, `seed + 2` … neu auf).

**Umsetzung:** Canvas 1024×1024 → `CanvasTexture` auf einer Plane 30×30, `MeshBasicMaterial({ toneMapped: false })`. Gezeichnet werden grüner Grund mit dezentem Raster (64 px), Pallets (Radius nach Restmenge), das Nest mit Rand, die Pheromon-Kreise und die Ameisen als weiße Kreise mit dunklem Rand. Die Farben stammen aus `drawS1` in `demo.html`. Die Pheromon-Kreise sind reine Darstellung: Alle 0,25 s Sim-Zeit wird jede Agentenposition gespeichert, nach 3 s verschwindet sie. Gezeichnet wird nur jeden 3. Frame (`JITTER_EVERY = 3`), ohne Interpolation. Ein Reset der Sim erkennt der Renderer an einem neuen `sim.agents`-Objekt und leert dann die Pheromon-Kreise.

**Geprüft:**

- Eigenes Playwright-Skript mit Station 1 allein, s1 Seed 1 (Nah- und Draufsicht): Nest, 31 Pallets, Ameisen und blaue, verblassende Kreise sind zu sehen. Nach dem Aussterben bleiben nur Nest und Pallets übrig. Keine Fehler.
- Echte Seite `?seed=1`, Kamera per Shift-Drag und Mausrad auf Station 1 gestellt, alle ~6 s ein Screenshot über 99 s: Bei 41 s lebt noch 1 Ameise. Bei 47 s gibt es eine neue Population mit neuer Pallet-Verteilung und leeren Diagrammen. Danach stirbt sie wieder aus. `tools/record.mjs 15` lief ohne Console-Fehler.
- Kosten (Chrome headless, ANGLE Metal, M1 Max, Median mit erzwungenem GPU-Sync): nur Rendern 0,5 ms, Rendern mit Neuzeichnen und Upload der 1024er-Textur 1,2–1,3 ms. Das Neuzeichnen kostet also etwa 0,7 ms, und zwar nur in jedem 3. Frame. Mipmaps an oder aus macht keinen messbaren Unterschied. Draw-Calls von Station 1 inklusive Diagrammen: konstant 4.

**Screenshot:** [img/NS-017-station1.png](../img/NS-017-station1.png)

**Vergleich mit `demo.html`:** Grund, Raster, Pallet-, Nest-, Pheromon- und Ameisenfarben sowie der Stil (Kreise mit Rand) sind gleich. Unterschiede: Die Daten kommen aus der echten s1-Sim (31 Pallets statt 5, Nestgröße aus `nest.radius`, keine Welt ohne Rand). Die Pheromon-Kreise entstehen regelmäßig alle 0,25 s statt zufällig.

**Abweichung:** Die Pixelmaße im Ticket (Pheromon-Radius `3 + life·9`) stammen vom 512er-Canvas der Demo. Auf 1024 px habe ich sie verdoppelt (`6 + life·18`, Ameise 10 px, Pallet 18 px), damit die Proportionen der Demo erhalten bleiben. Der Neustart liegt in `main.js`, damit der Renderer die Sim nur liest.

**Beobachtung Sim (nicht angefasst):** s1 stirbt bei Seed 1–3 an Tag 7–8 aus (Seed 1 aktuell: 50, 49, 35, 15, 8, 2, 0). Es gibt kaum Geburten, und die meisten Ameisen bleiben am Nest. Während meiner Arbeit hat NS-016 `params.js` geändert (11:04), dadurch haben sich die Zahlen zwischen zwei Läufen verschoben.

**Offen:** Ob die Pixelmaße bleiben sollen, entscheidet der Review. Der Untertitel „2022 · JavaScript · 50 Entities“ ist nicht Teil dieses Tickets.

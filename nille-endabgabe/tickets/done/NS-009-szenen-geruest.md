# NS-009 Szenen-Gerüst: drei Stationen und fester Takt

Meilenstein: M1 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-003

## Ziel

`main.js` baut drei Stationsflächen, hält drei Sim-Instanzen und treibt sie mit festem Takt an. Renderer docken über eine kleine Schnittstelle an.

## Kontext

Die Skizze `../demo.html` zeigt Anordnung und Kamerablick. Sie hatte keinen festen Takt, die Sim lief mit der Framerate. Auf 120 Hz lief sie also doppelt so schnell.

## Umsetzung

- Drei Platzhalterflächen 30×30 bei `X = -40, 0, 40` (siehe CONTEXT.md), dunkler Boden darunter auf `y = -3`.
- `const stations = [{ sim, renderer }, …]`. Renderer-Schnittstelle: `create(scene, sim, origin)` → `{ update(alpha, time) }`. Bis die echten Renderer da sind: ein Platzhalter, der Agenten als Punkte zeigt.
- Loop mit Akkumulator: `acc += frameDt; while (acc >= dt && steps < 4) { alle sims.step(); acc -= dt; steps++ }`, dann `renderer.update(acc / dt, time)` für Interpolation.
- Vorläufige Kamera: OrbitControls auf Station 2 (bis NS-041).

## Dateien

Geändert: `src/main.js`. Neu: `src/render/placeholder.js`.

## Fertig, wenn

- [x] Drei Flächen sichtbar, auf jeder bewegen sich Punkte
- [x] Sim-Tempo ist bei 60 Hz und 120 Hz gleich (Chrome DevTools → Rendering → Frame-Rate begrenzen, oder `tick` nach 10 s vergleichen ≈ 300)
- [x] Tab im Hintergrund und zurück: kein Sprung um Tausende Ticks (maximal 4 Schritte pro Frame)

## Quellen

- Glenn Fiedler, *Fix Your Timestep!* https://gafferongames.com/post/fix_your_timestep/

## Ergebnis

**Dateien:** `src/main.js` (geändert), `src/render/placeholder.js` (neu).

- Drei Flächen 30×30 bei `X = -40, 0, 40` (`MeshBasicMaterial`, `toneMapped: false`), dunkler Boden 400×400 auf `y = -3`.
- `stations = [{ sim, renderer }]` mit `createSim(PARAMS.s1|s2|s3, seed)`. Renderer-Schnittstelle `create(scene, sim, origin)` → `{ update(alpha, time) }`.
- Platzhalter: ein `THREE.Points` pro Station mit Puffer in `capacity`-Größe, `setDrawRange(0, count)`, Sim-Koordinaten direkt als `(x, 0, y)` und Objekt-Skalierung `30/4000`.
- Akkumulator-Loop mit `SIM_HZ = 30`, maximal 4 Schritte pro Frame, `update(acc / dt, time)`. OrbitControls mit Ziel Station 2.

**Prüfung:**
- `node tools/record.mjs 8 videos/check.mp4`, Kontaktbogen angesehen: drei Flächen sichtbar, die Punktwolken laufen auf allen drei Stationen vom Nest aus auseinander. Keine Konsolenfehler. Video danach gelöscht.
- Playwright-Skript (Scratchpad, nicht im Repo): `requestAnimationFrame` per `setTimeout` auf feste Rate gezwungen, `tick` über 10 s gemessen:
  - 30 Hz (28,8 fps): 299 Ticks
  - 60 Hz (59,8 fps): 299 Ticks
  - 120 Hz (111 fps): 300 Ticks
- Hintergrund-Tab simuliert durch einen 10-s-Stillstand von `requestAnimationFrame`: 19 Ticks in 10,5 s, höchstens 4 Schritte in einem Frame, also kein Nachholen.

**Abweichungen:**
- Zusätzlich zur Schleifengrenze `steps < 4` wird `frameDt` auf `4·dt` begrenzt. Sonst bliebe nach einer Pause ein riesiger Akkumulator stehen und die Sim würde danach noch minutenlang mit vierfacher Geschwindigkeit nachholen.
- `alpha` wird im Platzhalter noch nicht genutzt: Er zeigt die aktuellen Positionen. Interpolation machen die echten Renderer (wegen Swap-Remove über `id` bzw. die Bewegungsdaten, nicht über Indizes).

**Offen:**
- Alle drei Sims bekommen denselben Seed. Da `PARAMS.s2` und `PARAMS.s3` im Moment identisch sind, laufen Station 2 und 3 gerade identisch.
- Auf Station 1 (50 Agenten) sind die Punkte aus der Startkamera kaum zu sehen. Die Kamera ist ohnehin vorläufig (NS-041).

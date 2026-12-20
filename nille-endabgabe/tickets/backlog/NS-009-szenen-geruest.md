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

- [ ] Drei Flächen sichtbar, auf jeder bewegen sich Punkte
- [ ] Sim-Tempo ist bei 60 Hz und 120 Hz gleich (Chrome DevTools → Rendering → Frame-Rate begrenzen, oder `tick` nach 10 s vergleichen ≈ 300)
- [ ] Tab im Hintergrund und zurück: kein Sprung um Tausende Ticks (maximal 4 Schritte pro Frame)

## Quellen

- Glenn Fiedler, *Fix Your Timestep!* https://gafferongames.com/post/fix_your_timestep/

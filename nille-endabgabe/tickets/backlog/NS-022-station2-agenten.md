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

- [ ] 500 Agenten sichtbar in drei Farben, Träger erkennbar
- [ ] Ein Draw-Call für alle Agenten (plus einer für Träger), geprüft mit `renderer.info.render.calls`
- [ ] Kurzes Video mit `tools/record.mjs` von Station 2

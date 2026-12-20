# NS-036 Laufanimation: Dreifußgang im Vertex-Shader

Meilenstein: M4 · Kategorie: render-s3 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-035, NS-108

## Ziel

Hunderte Ameisen laufen sichtbar mit Beinen, ohne dass die Füße über den Boden rutschen. Ruhende Ameisen stehen still. Alles auf der GPU, ein Draw-Call.

## Kontext

Insekten laufen im **Dreifußgang (Tripod Gait):** Zwei Dreiecke aus Beinen wechseln sich ab. Gruppe A = L1, R2, L3, Gruppe B = R1, L2, R3, um eine halbe Periode versetzt. Gelesen in NS-108.
Damit die Füße nicht rutschen, hängt die Phase an der **zurückgelegten Strecke** (`odometer` aus der Sim), nicht an der Zeit.
Die Geometrie hat `aLimb` und `aPivot` (NS-035).

## Umsetzung

- `InstancedBufferAttribute aPhase` (float pro Instanz), jeden Frame gesetzt.
- `MeshStandardMaterial` + `onBeforeCompile`, im Vertex-Shader nach `#include <begin_vertex>`:
  - Für Beine: Rotation um die y-Achse durch `aPivot` mit Winkel `α`, dann Anheben (Formeln).
  - Für Antennen: kleines Wackeln `0.15·sin(uTime·6 + aPhase·0.3 + aLimb)`.
  - Körper: unverändert.
- Normalen mitdrehen (gleiche Rotation auf `objectNormal`).
- `customProgramCacheKey` setzen.

Params: `STRIDE = 0.6` (Schrittlänge in Körperlängen), `SWING = 0.35 rad`, `LIFT = 0.08` (Körperlängen).

## Formeln

- Phase: `φ = 2π · odometer · S / (STRIDE · antLength)`, mit `S` = Sim→Three-Faktor.
- Pro Bein: `φ_l = φ + (l ∈ {L1, R2, L3} ? 0 : π)`.
- Schwenk: `α = side · SWING · sin(φ_l)`, `side = −1` links, `+1` rechts. Vorzeichen so prüfen, dass sich der Fuß bei `sin(φ_l) > 0` nach +x bewegt. Mit einem Standbild testen.
- Anheben nur in der Vorschwung-Phase: `lift = LIFT · max(0, cos(φ_l)) · |p − aPivot| / legLength`. Der Fuß hebt mehr als die Hüfte.

## Dateien

Neu: `src/render/station3/antMaterial.js`, `src/render/station3/crowd.js`.

## Fertig, wenn

- [ ] Video: Ameisen laufen, Gruppen A/B sichtbar gegenläufig
- [ ] Stehende Ameise (Tempo 0) bewegt die Beine nicht
- [ ] Füße rutschen nicht sichtbar (Nahaufnahme-Video, 0.5× abspielen)
- [ ] Weiterhin 1 Draw-Call für die Masse

## Quellen

- Wilson 1966, *Insect Walking*, Annual Review of Entomology 11
- Wikipedia: Gait (Hexapod) https://en.wikipedia.org/wiki/Gait#Hexapod
- three.js `InstancedBufferAttribute`, `onBeforeCompile`

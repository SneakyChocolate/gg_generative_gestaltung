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

- [x] Video: Ameisen laufen, Gruppen A/B sichtbar gegenläufig
- [x] Stehende Ameise (Tempo 0) bewegt die Beine nicht
- [ ] Füße rutschen nicht sichtbar (Nahaufnahme-Video, 0.5× abspielen)
- [x] Weiterhin 1 Draw-Call für die Masse

## Quellen

- Wilson 1966, *Insect Walking*, Annual Review of Entomology 11
- Wikipedia: Gait (Hexapod) https://en.wikipedia.org/wiki/Gait#Hexapod
- three.js `InstancedBufferAttribute`, `onBeforeCompile`

## Ergebnis

**Dateien**

- Neu: `src/render/station3/antMaterial.js`
  - `createAntMaterial()`: `MeshStandardMaterial` mit Vertexfarben und `onBeforeCompile`.
  - Die Beine drehen sich um die y-Achse durch `aPivot` und heben sich beim Vorschwung. Die Normalen drehen mit; das geschieht nach `beginnormal_vertex`, weil three die Normalen vor `begin_vertex` transformiert. Die Antennen wackeln mit `uTime`.
  - `customProgramCacheKey` ist gesetzt.
- Neu: `src/render/station3/crowd.js`
  - `createCrowd(sim, heightAt)` gibt `{ mesh, update(time) }` zurück.
  - Ein `InstancedMesh` mit `capacity` Instanzen und `frustumCulled = false`. Pro Instanz gibt es `aPhase`, berechnet aus `odometer`.
  - Die Instanzen werden nur bei einem neuen Sim-Tick neu gesetzt. `uTime` wird in jedem Frame gesetzt.
  - Die Position ist `(x·S, heightAt, y·S)` und `rotation.y = −heading`. Die Ausrichtung an der Terrain-Normale fehlt noch (NS-037).
- Geändert: `src/render/station3/index.js`, minimal. Die Platzhalter-Punkte und ihre Konstanten sind entfernt, die Masse steht auf `heightAt`, und `update(alpha, time)` ruft `crowd.update(time)` auf.
- Geändert: `antGeometry.js` (NS-035), Füße vorn und hinten bei x = ±0.38.

**Prüfung** mit Playwright-Skripten im Scratchpad, die die Module über den Vite-Server laden. Bild: `tickets/img/NS-036-laufanimation.png`.

- **Vorzeichen** (oben im Bild): Draufsicht bei φ = 0, π/2, π, 3π/2. Die Testansicht färbt Gruppe A (L1, R2, L3) gelb und Gruppe B cyan. Bei φ = π/2 zeigen alle gelben Füße nach +x (zum Kopf), alle cyanen nach hinten. Bei 3π/2 ist es umgekehrt. Das Vorzeichen `side = −1` links stimmt also.
- **Laufen, A/B gegenläufig:**
  - 28 Ticks mit 90 Sim-Einheiten/s gerendert und als 15-fps-Video zusammengesetzt (0.5×).
  - Dazu ein Video der echten s3-Masse in Nahaufnahme. Die Videos habe ich als Frame-Bögen angesehen und danach gelöscht.
  - Die zwei Dreiecke heben und schwenken abwechselnd.
  - Mitte im Bild: s3-Masse auf dem Terrain.
- **Stehende Ameise:** Eine zweite Ameise hat ein konstantes `odometer`. Im Differenzbild zweier Frames (Tick 3 und Tick 20) unterscheiden sich nur ihre Antennen, die Beine bleiben gleich.
- **Draw-Calls:** Eine Szene mit nur der Masse (704 Ameisen nach 600 Ticks s3) ergibt `renderer.info.render.calls = 1`. Station 3 über `index.js` mit 590 Ameisen braucht 5 Calls für alles im Bild. Die volle App (`?seed=1`) läuft ohne Fehler in der Konsole.
- **Rutschen, nur teilweise erfüllt.** Unten im Bild ist eine Seitenansicht des Streifens 0 < y < 0.004, 120 Unterschritte übereinandergelegt, rechte Beine rot, grün, blau. Jeder Fußabdruck ist ein schmaler Fleck statt eines Strichs. Die Restbewegung im Stand beträgt etwa 0.06 Körperlängen (≈ 0.013 Einheiten bei 0.2 Länge).
  - Mit dem Sinus-Schwenk ist sie unvermeidbar, weil die Sinus-Geschwindigkeit nicht konstant ist und Vorder- und Hinterfüße um die Coxa einen Bogen beschreiben.
  - Aus der Stationsentfernung ist das nicht zu sehen. In einer extremen Nahaufnahme gleiten die Füße leicht.
  - Ganz weg ginge es nur mit einem anderen Schwenkprofil (Sägezahn statt Sinus), also einer anderen Formel als im Ticket.

**Abweichungen**

- **`SWING = 0.55` statt 0.35.**
  - Mit 0.35 überstreicht ein Fuß im Stand nur ~0.18 Körperlängen, während der Körper 0.3 (STRIDE/2) vorankommt. Die Füße rutschen dann um ~0.13 Körperlängen pro Schritt.
  - Für Rutschfreiheit muss gelten `sin(SWING) · Fußabstand seitlich (0.25) ≈ STRIDE / 4`. Nachgerechnet liegt das Minimum bei 0.55.
- **`STRIDE = 0.6` und `LIFT = 0.08`** wie im Ticket.
- **Länge:** `ANT_LENGTH = 0.2 · gSize` ist schon in `crowd.js`, weil die Phase dieselbe Länge braucht wie die Skalierung. Sonst rutschen große Ameisen. NS-037 kann den Wert übernehmen.
- **Phase:** `aPhase` wird modulo 20π gespeichert. Damit bleibt die Phase in float32 genau, und das Antennen-Wackeln `0.3·aPhase` springt nicht (0.3 · 20π = 6π).

**Offen**

- **NS-108 steht aus.** Prüfen sind `SWING` (0.55 rad), `LIFT` (0.08 Körperlängen) und `STRIDE` (0.6 Körperlängen). Gekoppelt sind `STRIDE` ↔ `SWING` ↔ seitlicher Fußabstand (`FOOT_Z` in `antGeometry.js`). Wer einen Wert ändert, muss die anderen nachziehen (Bedingung oben).
- Phase und Position springen mit 30 Hz (Sim-Takt). Schnelle Speed Scouts machen ~10 Schritte/s, also gut 2 rad Phase pro Tick. Für flüssige 120 Hz müssten Position und `odometer` mit `alpha` interpoliert werden. Das ist nicht gemacht, weil die anderen Stationen auch nicht interpolieren.
- Schatten (NS-043): Der Standard-Tiefenshader kennt die Beinbewegung nicht. Für korrekte Schatten braucht es ein `customDepthMaterial` mit demselben Patch.

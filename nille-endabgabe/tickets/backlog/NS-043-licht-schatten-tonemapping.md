# NS-043 Licht, Schatten, Tone Mapping

Meilenstein: M5 · Kategorie: look · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-037

## Ziel

Station 3 hat warmes, tief stehendes Licht mit weichen, langen Schatten. Stationen 1 und 2 bleiben unbeleuchtet und farbtreu.

## Kontext

Der Kontrast zwischen den Stationen soll über *mehr Technik pro Station* entstehen, nicht über Effekte überall (Konzept, Lesbarkeit). Licht ist das stärkste Mittel dafür: 2022 und 2024 flach, heute Licht und Schatten.
Referenz: Makro-Naturfilm, goldene Stunde (Moodboard NS-107). `../ant-studio/index.html` nutzt `AgXToneMapping` und `RoomEnvironment` für die Kutikula-Reflexe.

## Umsetzung

- `src/look/lights.js`:
  - Sonne: `DirectionalLight('#ffd9a8', 3)`, Elevation ~20°, Azimut so, dass die Schatten schräg zur Kamera im Porträt fallen.
  - Füll-Licht: `HemisphereLight('#bcd4ff', '#3b2a1e', 0.6)`.
  - Umgebung: `PMREMGenerator` + `RoomEnvironment` → `scene.environment`, Stärke über `envMapIntensity ≈ 0.3` an den Station-3-Materialien (`scene.environmentIntensity` gibt es erst ab r163). Zweck: Glanzlichter auf den Ameisen.
- Schatten: `renderer.shadowMap.enabled = true`, `type = PCFSoftShadowMap`. `sun.shadow.mapSize = 2048²`. Schattenkamera orthografisch eng um Station 3 (±16), `bias = −0.0005`, `normalBias = 0.02`. `castShadow` nur für Ameisen, Hero, Steine, Nadeln. `receiveShadow` für Boden, Steine.
- `renderer.toneMapping = AgXToneMapping`, `toneMappingExposure = 1`. Alle Materialien von Station 1 und 2 (inkl. Diagramme) `toneMapped: false`, damit Royalblue royalblue bleibt.
- Station 1/2 empfangen keine Schatten und sind nicht im Schattenfrustum.

## Dateien

Neu: `src/look/lights.js`. Geändert: `src/main.js`, Station-3-Materialien.

## Fertig, wenn

- [ ] Porträt-Screenshot: Ameise wirft weichen Schatten aufs Relief, keine Schatten-Akne
- [ ] Station 1/2: Farben pixelgleich zu vorher (Pipette auf Royalblue)
- [ ] Kosten der Schatten gemessen (`perf.js`, an/aus)

## Quellen

- three.js Shadows: https://threejs.org/manual/#en/shadows
- AgX: https://github.com/sobotka/AgX

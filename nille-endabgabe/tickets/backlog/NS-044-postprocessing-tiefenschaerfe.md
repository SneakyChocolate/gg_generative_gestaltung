# NS-044 Postprocessing und Tiefenunschärfe

Meilenstein: M5 · Kategorie: look · Priorität: P1 · Größe: M · Bearbeiter: agent · Abhängig von: NS-041, NS-039

## Ziel

In Station 3 trennt eine Tiefenunschärfe die Hauptfigur von der Masse, wie bei echter Makrofotografie. An Station 1 und 2 ist sie aus.

## Kontext

Konzept: „Hierarchie: 1 Hauptfigur, 3–5 Nebenfiguren, dann Masse. Die Masse ist unscharf, klein oder entsättigt.“ Dozenten-Feedback: wenige Effekte, gut gemacht: Tiefenunschärfe, leichtes Bloom, Licht/Schatten.
Makro-Look entsteht durch sehr geringe Schärfentiefe: Nur ein paar Millimeter sind scharf, also hier ein Bruchteil einer Ameisenlänge.
Fertige Kette in `../ant-studio/index.html` ab Zeile 138: `EffectComposer` mit `HalfFloatType`-RenderTarget (`samples: 4`), `RenderPass` → `BokehPass({ focus: 4, aperture: 0.004, maxblur: 0.008 })` → `UnrealBloomPass` → `OutputPass`. Werte dort gelten für eine andere Szenengröße und müssen neu eingestellt werden.

## Umsetzung

- `src/look/post.js`: Composer wie in ant-studio, ohne GTAO und ohne Film-Pass (bewusst wenige Effekte). `composer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`.
- `OutputPass` am Ende ist Pflicht, sonst stimmen Tone Mapping und sRGB nicht.
- Fokus pro Frame: `bokeh.uniforms.focus.value = camera.position.distanceTo(focusTarget)`, mit `focusTarget` aus dem Keyframe (NS-041: `'hero'` → `hero.target`).
- Blende: `aperture = dof · APERTURE_MAX`, mit `dof` aus dem Director weich interpoliert. Bei `dof = 0` den Pass deaktivieren (`enabled = false`), spart Leistung an Station 1/2.

## Formeln

- BokehPass rechnet vereinfacht: `blur = clamp((depth − focus) · aperture, −maxblur, maxblur)`.
- Zum Verstehen (Dünne Linse): Zerstreuungskreis `c = A · f · |S₂ − S₁| / (S₂ · (S₁ − f))`. Kleiner Fokusabstand `S₁` (Makro) → großes `c` → stark unscharfer Hintergrund. Deshalb wirkt dieselbe Blende im Porträt stärker als in der Übersicht. Das ist gewollt.

## Dateien

Neu: `src/look/post.js`. Geändert: `src/main.js`.

## Fertig, wenn

- [ ] Porträt: Kopf der Hero-Ameise scharf, Masse dahinter weich (Screenshot)
- [ ] Station 1/2: keine Unschärfe, Pass deaktiviert
- [ ] Kosten gemessen, fps ≥ 60 bei pixelRatio 1.5

## Quellen

- three.js Beispiel `webgl_postprocessing_dof`
- Circle of confusion: https://en.wikipedia.org/wiki/Circle_of_confusion

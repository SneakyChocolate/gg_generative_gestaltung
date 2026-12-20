# NS-042 Untertitel und Blenden

Meilenstein: M5 · Kategorie: director · Priorität: P1 · Größe: S · Bearbeiter: agent · Abhängig von: NS-041

## Ziel

Pro Station ein dezenter Untertitel. Am Ende der Fahrt eine Blende nach Schwarz, die den Neustart (NS-053) verdeckt.

## Kontext

Untertitel laut Konzept:

- Station 1: „2022 · JavaScript · 50 Entities“
- Station 2: „2024 · Java · multithreaded · 500 Entities“
- Station 3: „Heute · Three.js · 3D“ (Text mit Philipp final abstimmen)
Die Zahl der Entities darf live sein (aktuelle Population), wenn es ruhig bleibt.

## Umsetzung

- `src/director/overlay.js`: ein `<div>` unten mittig, Text aus dem aktuellen Keyframe (`subtitle`). Wechsel: Fade-out 0.4 s, Text tauschen, Fade-in 0.6 s (CSS `transition`).
- Schrift: eine einzige, zurückhaltend, Kapitälchen oder Mono mit Laufweite `0.08em`. Mit Philipp wählen, Default `ui-monospace`.
- Blende: Vollbild-`<div>` schwarz, `opacity` 0 → 1 über 1.5 s, Callback `onBlack()`, dann 1 → 0.
- Die Notizzettel aus der Skizze kommen **nicht** in die Abgabe.

## Dateien

Neu: `src/director/overlay.js`. Geändert: `src/director/camera.js`, `index.html` (CSS).

## Fertig, wenn

- [ ] Untertitel wechseln synchron zu den Stationen
- [ ] Blende am Ende ohne Flackern

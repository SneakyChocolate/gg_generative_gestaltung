# NS-053 Neustart mit neuem Seed und Vorlauf

Meilenstein: M6 · Kategorie: director · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: NS-042

## Ziel

Nach dem Endbild Blende, alles beginnt mit neuem Seed von vorn. Wenn die Kamera Station 2 erreicht, sind dort schon Straßen zu sehen.

## Kontext

Aufgabe: „Ein immer wieder gleicher Ablauf ist nicht gewollt.“ Konzept: „Danach Überblendung, neuer Seed, alles beginnt von vorn und läuft jedes Mal anders.“
Problem: Straßen brauchen ~1 min Sim-Zeit. Darum läuft im Schwarz ein Vorlauf (`stepMany`), verteilt über mehrere Frames, damit das Bild nicht einfriert.

## Umsetzung

- `onBlack()` (NS-042): neuer Seed (wie NS-002), alle Sims `reset(seed)`, Terrain/Streuung von Station 3 neu aufbauen (alte Geometrien und Texturen `dispose()`!), Diagramme leeren.
- Vorlauf: `WARMUP_SECONDS = 45` pro Sim (s1: 0, damit Station 1 bei Tag 0 beginnt und man das Aussterben sieht). Pro Frame höchstens `200` Ticks, bis fertig. Erst dann Blende auf.
- Seed klein in der Ecke einblenden? → Philipp fragen. Default: nein, nur Konsole.

## Dateien

Geändert: `src/director/overlay.js`, `src/main.js`, Station-3-Aufbau (Neuaufbau-Funktion).

## Fertig, wenn

- [ ] 5 Durchläufe hintereinander: jedes Mal anderes Terrain, andere Straßen
- [ ] `renderer.info.memory.geometries` und `.textures` nach 5 Durchläufen gleich wie nach einem (kein Leck)
- [ ] Schwarzphase ≤ 4 s

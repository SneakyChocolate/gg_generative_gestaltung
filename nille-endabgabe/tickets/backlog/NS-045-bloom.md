# NS-045 Bloom, dezent

Meilenstein: M5 · Kategorie: look · Priorität: P2 · Größe: S · Bearbeiter: agent · Abhängig von: NS-044

## Ziel

Nur die hellsten Glanzlichter (Sonne auf Kutikula, nasse Stellen) blühen leicht auf. Niemand soll Bloom bewusst bemerken.

## Kontext

„Leichtes Bloom“ ist ausdrücklich erlaubt, aber nur als Unterstützung. Wenn es nach Effekt aussieht, ist es zu stark. Startwerte aus `../ant-studio/index.html`: `UnrealBloomPass(res, 0.12, 0.35, 0.95)`.

## Umsetzung

- `UnrealBloomPass(new Vector2(w/2, h/2), strength, radius, threshold)` zwischen Bokeh und Output. Halbe Auflösung spart Leistung und fällt bei Bloom nicht auf.
- Startwerte: `strength 0.12`, `radius 0.35`, `threshold 0.95`.
- Nur in Station 3 aktiv (`enabled` vom Director wie DoF).
- A/B-Umschalter in `perf.js`-Toggles.

## Formeln

`UnrealBloomPass`: Helligkeit über `threshold` wird extrahiert, über eine Mip-Kette (5 Stufen) geblurrt und mit `strength` addiert. `radius` mischt die Stufen.

## Fertig, wenn

- [ ] A/B-Screenshot an/aus: Unterschied nur an Glanzlichtern sichtbar
- [ ] Philipp entscheidet, ob es bleibt (im Ergebnis vermerken)

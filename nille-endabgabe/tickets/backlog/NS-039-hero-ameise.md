# NS-039 Hero-Ameise

Meilenstein: M4 · Kategorie: render-s3 · Priorität: P0 · Größe: M · Bearbeiter: agent · Abhängig von: NS-037

## Ziel

Eine Ameise der Masse wird für das Porträt durch das detaillierte Modell aus ant-studio ersetzt: gleiche Position, gleiche Gene, gleiche Bewegung. Die Kamera kann ganz nah heran.

## Kontext

Konzept, Station 3: „Kamera: zuerst ein Porträt einer Ameise (Textur zeigen), dann ein Zurückziehen auf die Gruppe.“ Die Hero-Ameise ist kein Statist, sondern ein echter Agent der Sim. Stirbt er, wird ein anderer gewählt.
Detailmodell: `createAnt(form, presetName)` aus `../ant-studio/ant-v2.js` (Zeile ~209), Preset `'Rote Waldameise'`. Rückgabewert und Aufbau dort nachlesen: Sind die Beine eigene Meshes oder eingebacken?
Verfolger-Kamera als Vorbild: `../../ha5/follow-cam.js`.

## Umsetzung

1. `ant-v2.js`, `ant-material-v2.js`, `ant-material.js`, `ant.js` nach `src/render/station3/hero/` kopieren (Quellenangabe).
2. Größe auf `antLength · gSize` des gewählten Agenten skalieren, Vorwärtsachse prüfen (Konvention +x), Offset falls nötig.
3. Hero-Auswahl: der lebende Agent mit `job = 0`, der dem Porträt-Kamerapunkt am nächsten ist, sobald die Kamera Station 3 anfährt. Seine Instanz in der Masse ausblenden (Matrix mit Skalierung 0).
4. Pose jeden Frame wie in NS-037. Beine:
   - eigene Meshes → in JS mit denselben Formeln wie NS-036 drehen
   - eingebacken → `aLimb`/`aPivot` nachträglich per Nähe zu den Beinachsen zuordnen, oder Beine statisch lassen, wenn die Kamera nur den Kopf zeigt. Entscheidung im Ergebnis begründen.
5. `hero.target` (Object3D) für Director und Tiefenunschärfe bereitstellen (NS-041, NS-044).

## Dateien

Neu: `src/render/station3/hero/*`, `src/render/station3/hero.js`.

## Fertig, wenn

- [ ] Nahaufnahme-Screenshot: Textur und Haare sichtbar
- [ ] Hero bewegt sich mit der Sim, kein Springen beim Umschalten Instanz ↔ Hero
- [ ] Hero-Tod während des Porträts führt nicht zu Fehlern (Test: Hero-Agent manuell entfernen)

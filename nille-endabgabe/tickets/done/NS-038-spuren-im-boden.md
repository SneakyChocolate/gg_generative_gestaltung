# NS-038 Pheromonspuren im Boden

Meilenstein: M4 · Kategorie: look · Priorität: P1 · Größe: M · Bearbeiter: agent · Abhängig von: NS-032, NS-021

## Ziel

Die Straßen aus Station 2 gibt es auch in Station 3, aber realistisch: als dunklere, festgetretene Pfade im Erdboden, nicht als bunte Farbe.

## Kontext

Echte Pheromone sind unsichtbar. Echte Ameisenstraßen sieht man aber trotzdem, weil der Boden dort festgetreten und blank ist. Das ist die Übersetzung der Pheromonkreise von 2022 in „echte Welt“ (Konzept: „aus den Pheromon-Kreisen werden echte Spuren auf der Erde“).
Hook und Uniform `uTrail` sind in NS-032 vorbereitet. Die Feld-Textur-Umrechnung gibt es in NS-021.

## Umsetzung

- Eigene `DataTexture` aus dem s3-Feld (weiß + blau summiert, grün getrennt), `LinearFilter`, Update höchstens 10× pro Sekunde (Spuren ändern sich langsam).
- Im Fragment-Shader des Bodens: Weltposition → UV der Station, `t = smoothstep(0.05, 0.6, trail)`:
  - `diffuseColor.rgb *= 1.0 − 0.35·t` (dunkler, feucht)
  - `roughnessFactor *= 1.0 − 0.25·t` (etwas glänzender)
- Grüne Futtermarke: Optik offen. Default: unsichtbar.
- Optional (P2): stilisierte Variante als Umschalter `?trails=stylized` mit Farbe wie Station 2, um beide Versionen zu vergleichen.

## Dateien

Geändert: `src/render/station3/soilMaterial.js`, `src/render/station3/index.js`.

## Fertig, wenn

- [x] Nach ~1 min sind Pfade zwischen Nest und Futter im Boden sichtbar
- [x] Pfade liegen exakt unter den laufenden Ameisen (Ausrichtung geprüft)
- [x] Screenshot vorher/nachher

## Ergebnis

**Dateien:** geändert `src/render/station3/soilMaterial.js` (Shader-Wirkung), `src/render/station3/index.js` (`createTrailTexture`, Upload höchstens alle 0.1 s über `update(alpha, time)`).

**Umsetzung:**
- `DataTexture` 256² RGBA aus `sim.field`: R = gesättigt(blau + weiß), G = gesättigt(grün), `LinearFilter`. Die Sättigung ist dieselbe wie in NS-021 (`1 − exp(−3·v)`, als Tabelle mit 1024 Stufen). Ohne sie lagen die meisten Pfadzellen nach 60 s unter 0.3 und fielen nach dem `smoothstep` fast ganz weg. Texelzeile = `gy`, ohne Spiegelung, passend zu `vTrailUv = position.xz / 30 + 0.5`.
- Shader nach `roughnessmap_fragment`: `t = smoothstep(0.05, 0.6, trail)`, `diffuseColor *= 1 − 0.65·t`, `roughnessFactor *= 1 − 0.25·t`. Nach `normal_fragment_maps` kommt `normal = mix(normal, nonPerturbedNormal, 0.8·t)`: Auf dem Pfad verschwinden die Krümel, der Boden wirkt festgetreten und glatt.
- Grüne Futtermarke liegt in G, ist aber unsichtbar (Default laut Ticket).

**Abweichungen:**
- Abdunklung **0.65 statt 0.35**. Gemessen: 0.35 linear heißt auf dem dunklen Boden nur ca. 12 % weniger Helligkeit auf dem Bildschirm. Im Streiflicht ging das im Relief unter (Pixelvergleich mit und ohne Spur-Textur: Unterschied da, mit dem Auge nicht zu sehen).
- Zusätzlich die Glättung der Normalen (s. o.). Aus der Schräge gegen das Licht glänzen die Pfade dadurch leicht, sie wirken „blank“ statt nur dunkel.
- `?trails=stylized` (P2) nicht umgesetzt.

**Geprüft** (Playwright, SwiftShader, Seed 2):
- Vorher/nachher von oben, ohne Ameisen, 0 s gegen 60 s (1800 Ticks): `img/NS-038-vorher-nachher-60s.png`. Nach 60 s ist der Stern aus Pfaden vom Nest zu den Pallets im Boden zu sehen. Dass die Arme an Pallets enden, zeigt die Spur-Textur selbst als Bild (G-Kanal an den Armenden).
- Ausrichtung, zwei Tests: (1) ins leere Feld ein unsymmetrisches L aus Deposits bei Sim `(1000…1800, 1000)` und `(1000, 1000…1800)` geschrieben, dazu rote Marker bei `(x·S, heightAt, y·S)`. Jeder dunkle Fleck liegt mittig unter seinem Marker, in beiden Achsen, also nicht gespiegelt. (2) Nach 60 s Sim dieselbe Draufsicht mit und ohne Crowd-Ameisen: Die Ameisenkolonne liegt genau auf dem dunklen, glatten Band.
- Kosten: `update()` von Station 3 inklusive Spur-Upload 0.2–0.3 ms Median (CPU, 1046 Agenten). Der Upload läuft höchstens 10× pro Sekunde. Die GPU-Kosten (ein Texture-Upload 256², ein Texturzugriff mehr im Boden-Shader) sind mit SwiftShader nicht sinnvoll messbar.

**Offen:**
- Die Lesbarkeit hängt am Licht (NS-043). Mit dem vorläufigen Streiflicht sind die Pfade aus der Übersicht dezent sichtbar, im Porträt deutlich.
- Idee, nicht umgesetzt: Echte Ameisenstraßen sind frei von Streu. Nadeln, die auf starken Pfaden liegen, auszublenden (Vertex-Shader der Nadeln liest `uTrail`), würde die Pfade noch klarer und realistischer machen.

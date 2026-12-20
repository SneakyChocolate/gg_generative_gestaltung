# NS-046 Bildhierarchie: Masse zurücknehmen

Meilenstein: M5 · Kategorie: look · Priorität: P2 · Größe: S · Bearbeiter: agent · Abhängig von: NS-044

## Ziel

In Station 3 ist auf einen Blick klar, wohin man schauen soll: Hero, dann 3–5 Nebenfiguren, dann die Masse.

## Kontext

Konzept, Lesbarkeit: „Hierarchie: 1 Hauptfigur, dann 3–5 Nebenfiguren, dann Masse. Die Masse ist unscharf, klein oder entsättigt.“ Die Unschärfe macht NS-044. Hier geht es nur um Farbe, und nur falls die Unschärfe nicht reicht. **Erst nach NS-044 bewerten, ob das Ticket überhaupt nötig ist.**

## Umsetzung

- Uniform `uHeroPos` im Ameisen-Shader. Sättigung und Helligkeit fallen mit der Distanz zum Hero: `k = smoothstep(R0, R1, distance(worldPos, uHeroPos))`, `color = mix(color, vec3(luma(color)), 0.5·k)`, `color *= 1.0 − 0.2·k`.
- `R0 = 1.0`, `R1 = 6.0`. Nur aktiv, solange der Director `focus: 'hero'` hat, sonst weich auf 0.

## Fertig, wenn

- [ ] A/B-Screenshot
- [ ] Philipp entscheidet, ob es bleibt

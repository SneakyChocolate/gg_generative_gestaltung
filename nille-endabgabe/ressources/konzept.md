# Konzept Endabgabe: „Natural Selection – vier Jahre in einer Szene“

Stand: 2026-12-19 · Abgabe: 08.02.2027, 10:00 · ZIP max. 100 MB

## Kernidee

Mein persönliches Ausgangsmaterial ist mein Projekt **Natural Selection**. Ich habe es vor ca. 4 Jahren gestartet, und seitdem bauen viele Uni-Projekte thematisch darauf auf, bis hin zur Bachelorarbeit. Die Endabgabe zeigt die **Entwicklung dieses Projekts über die Jahre** als eine einzige zusammenhängende 3D-Szene mit Kamerafahrt:

1. das primitive Original (2D, JavaScript),
2. die weiterentwickelte Version (Java, multithreaded, Statistiken),
3. die heutige Version: 3D-Ameisen in Three.js mit echten Modellen, Texturen und Umgebung. Das ist der „Wow“-Moment.

**Satz, den das Publikum danach sagen soll:**
„Dieselben Regeln der natürlichen Selektion, und man sieht, wie das Projekt über die Jahre gewachsen ist. Am Ende leben die Agenten in einer echten Welt.“

## Das Original: was im Repo steht

Repo: https://github.com/SilentNille/natural-selection (158 Commits, Juni bis Oktober 2024, Hauptphase August 2024). Das Repo enthält **nur die Java-Version** (Station 2). Die frühe reine JS-Version (2022) mit den Diagrammen ist nicht drin und auch nicht anderswo erhalten.

**Architektur:** Ein Java-Server (`Game.java`, eigener HTTP-Server über Sockets, Threads mit `ScheduledExecutorService`, `CopyOnWriteArrayList`) rechnet die Simulation. Ein JS-Canvas-Client (`index.html`) fragt den Zustand per `fetch` an `127.0.0.1:9090` 60× pro Sekunde ab und zeichnet ihn. Dazu Kamera mit Zoom und Grid, außerdem Logging und Laden des Zustands über eine Logdatei.

**Welt:**
- **Stants** (Ameisen) als Kreise, Start mit **500 Stück**.
- **Gene pro Stant:** `job`, `drunkenness` (1.0–3.5, wie zufällig die Laufrichtung schwankt), `sight` (300–500), `speed`.
- **Jobs mit Farbe:** Porter (royalblue), Vision Scout (green, sieht weiter), Speed Scout (palegreen, läuft schneller).
- **Nest** (Sienna, Radius 300) mit Futtervorrat und Maximalkapazität.
- **Pallets** = Futterquellen (grün, je 20 Einheiten): 1 nahe beim Nest, 50 weit verstreut außerhalb des Zentrums.
- **Chunks** (1000×1000) als räumliches Raster, damit Nachbarn schnell gefunden werden. Leere Chunks werden regelmäßig entfernt.

**Regeln (Pheromone, drei Sorten):**
- **Blau:** Spur beim Suchen (nicht gesättigt).
- **Weiß:** Spur auf dem Rückweg mit Futter (gesättigt).
- **Grün:** Markiert eine gefundene Futterquelle.
- Pheromone verblassen mit der Zeit (ca. 10 s), ihr Radius schrumpft mit der Intensität. Wenn eine Ameise ein nahes Pheromon der gleichen Sorte findet, **verstärkt** sie es (+0.1 Intensität, +10 s Lebenszeit), statt ein neues zu legen. So entstehen von selbst Straßen.
- Suchende folgen grünen, dann weißen Pheromonen. Gesättigte folgen blauen oder laufen direkt zum Nest.

**Noch offen im Original** (laut README und TODOs): Tageszyklus, Hunger, **Fortpflanzung und Mutation in der Nacht**. Die natürliche Selektion selbst war also noch nicht fertig. Die Endabgabe kann sie zum ersten Mal *vollständig* zeigen, und das ist eine schöne Pointe für die Geschichte.

**Für die Endabgabe heißt das:**
- Die Regeln (drei Pheromone, Verstärkung, Jobs als Gene, Nest und Futter) übernehme ich 1:1 als Regelsystem aller drei Stationen. Dieselben Regeln, eine andere Darstellung.
- Die Job-Farben aus dem Original werden in Station 3 zu Farbakzenten am Ameisenmodell (z. B. Gaster-Tönung). So bleibt sichtbar, dass es dieselben Wesen sind.
- In Station 3 werden aus den Pheromon-Kreisen echte Spuren auf der Erde (Decal bzw. Feld-Textur). Im Vergleichsbild am Ende liegen alte Kreise und neue Spuren nebeneinander.

## Dramaturgie: drei Stationen in einer Szene

Alle drei Stationen stehen **gleichzeitig in derselben 3D-Szene**, zum Beispiel nebeneinander auf dem Boden oder als „Inseln“. Die Kamera fährt von einer zur nächsten und **hält** bei jeder ein paar Sekunden. Es gibt keine Interaktion. Bewegen kann man sich nur im Debug-Modus.

### Station 1: Der Anfang (2D, JS)
Es gibt keinen Code und keine Screenshots mehr. Nachbau nach der Beschreibung aus dem Gedächtnis, **nur Kreise**:

- **Hintergrund:** grün, darüber ein sehr dezentes Raster in etwas dunklerem Grün. Es soll nur ein Gefühl für den Raum geben, nicht stören.
- **Nest:** in der Mitte ein Kreis mit Rand. (Damals war es ein selbst gezeichneter Smiley. Den lasse ich bewusst weg, weil er nur verwirrt.)
- **Stants:** Kreise mit Rand, ca. 50 Stück.
- **Pheromone:** transparente Kreise, die mit der Zeit kleiner und durchsichtiger werden.
- Bewusst unbalanciert: Die Population stirbt schnell aus. Optional künstliches Ruckeln als Zitat des damaligen Laggens.
- Look: flach, keine Beleuchtung, kein Effekt. Sie steht als flache Plane in der 3D-Szene.
- **Diagramme (gab es schon in dieser Version):** schlichte **Liniendiagramme**, die live mitwachsen. Mit jedem neuen Tag kommt ein Datenpunkt dazu, und die x-Achse staucht sich so, dass immer die ganze Breite genutzt wird.
  - Population über die Zeit
  - Tote pro Tag vs. Geburten pro Tag
  - Durchschnitt der Stats über die Zeit. Man sieht, welche Eigenschaften aussterben und welche sich vererben.
  - Die Diagramme erscheinen als flache Panels neben der Plane und werden aus den echten Simulationsdaten gezeichnet. Den alten Code baue ich nicht nach, nur Stil und Verhalten.
- Untertitel: „2022 · JavaScript · 50 Entities“.

### Station 2: Die Weiterentwicklung (2024, Java-Server + JS-Canvas)
Nachbau nach dem Repo (siehe „Das Original“):

- **500 Stants**, dazu Nest und Futterquellen (Pallets), Kamera mit Zoom und Grid.
- **Farben der Jobs:** Porter, Vision Scout und Speed Scout lassen sich unterscheiden.
- **Drei Pheromonfarben** (blau suchen, weiß heimkehren, grün Futter). Durch die Verstärkung bilden sich sichtbar **Straßen**. Das ist der große Fortschritt gegenüber Station 1 und die Hauptsache in diesem Bild.
- Optional das Chunk-Raster (1000er) als feine Linien, als Andeutung von „Optimierung und Multithreading“.
- Immer noch 2D und flach, aber dichter und strukturierter als Station 1.
- Untertitel: „2024 · Java · multithreaded · 500 Entities“.

### Station 3: Heute (3D, Three.js)
- Ameisenmodell aus `ant-studio/` mit Material und Textur, Nahaufnahme möglich.
- Boden aus **Erde**: Terrain mit Höhenrelief, Pflanzen, Steine, Futterquellen. Kein Papier, keine Leinwand, damit es nah am Originalprojekt bleibt.
- Dieselbe Logik der natürlichen Selektion wie in Station 1 und 2, jetzt sichtbar über Verhalten, Pheromonspuren und vererbte Gene.
- Kamera: zuerst ein Porträt einer Ameise (Textur zeigen), dann ein Zurückziehen auf die Gruppe.

### Abschluss: Vergleichsbild
- Nach den drei Stationen fährt die Kamera hoch und zeigt alle drei Stationen nebeneinander von oben. Alternativ wird ein Vergleichsbild eingeblendet.
- Zu sehen ist **was jede Version hinterlassen hat**: Bewegungs- bzw. Pheromonspuren und die Endverteilung der Stats. Vorher und nachher auf einen Blick.
- Danach Überblendung, neuer Seed, alles beginnt von vorn und läuft jedes Mal anders.

## Regelsystem

- **Algorithmus statt trainiertem neuronalem Netz.** Das Regelsystem soll nachvollziehbar sein (Anforderung der Aufgabe), eine Black Box lässt sich im Vortrag schlecht erklären, und Netze bewegen sich oft zappelig.
- Bewegung: Steering bzw. Boids-Anteile plus Pheromonfeld (Stigmergie).
- **Gene pro Agent** (z. B. Tempo, Wahrnehmung, Größe, Spurstärke, Neugier). Bei der Fortpflanzung werden sie vererbt und mutiert. Wer kein Futter findet oder gefressen wird, stirbt. Das ist die natürliche Selektion.
- Gene im Bild sichtbar machen, z. B. über Farbton und Größe der Agenten. Dann sieht man die Selektion auch ohne Diagramm.
- **Kein Räuber** (Entscheidung vom 2026-12-19). Selektion entsteht nur durch Futter und Hunger. Risiko: Die Bewertung nennt „Flucht vor Raubfischen / Jagd“ als 1 von 5 Punkten. Der Text ist vermutlich aus HA5 kopiert, trotzdem beim Dozenten nachfragen. Falls er doch nötig ist, ließe er sich spät als Spinne in Station 3 nachrüsten.
- Optional: 2–3 Berufe (z. B. Sammlerin, Späherin) aus Mockup C2. Höchstens so viele, sonst wird es unübersichtlich.

## Was ist Zufall, was fest

| Zufällig pro Durchlauf | Fest |
|---|---|
| Start-Gene, Futterorte, Terrain-Seed, Pflanzenverteilung | Kamerafahrt und Haltepunkte |
| Verlauf der Population (emergent) | Farbwelt, Ameisenmodell |
| Endbild der Spuren | Aufbau der drei Stationen |

## Lesbarkeit: Regeln für die Bildgestaltung

- **Eine Hauptsache pro Moment.** Die Kamera zeigt immer genau eine Station.
- Hierarchie: 1 Hauptfigur, dann 3–5 Nebenfiguren, dann Masse. Die Masse ist unscharf, klein oder entsättigt.
- Ruhige Kamera, wenn viel passiert, bewegte Kamera, wenn wenig passiert.
- Die Regel steht im Bild: Spur = Pheromon, Farbe = Gen bzw. Zustand, Rot = Gefahr.
- Wenige Effekte, gut gemacht (Feedback vom Dozenten): Tiefenunschärfe, leichtes Bloom, Licht bzw. Schatten in Station 3. Der Kontrast zwischen den Stationen entsteht über *mehr Technik pro Station*, nicht über Effekte überall.
- Pro Station ein dezenter Untertitel (Jahr, Technik, Anzahl der Entities).

## Technik

- Zuerst **reines Three.js** ausprobieren: InstancedMesh für die Masse, volle Modelle nur für die Hauptfiguren.
- Falls es laggt, gibt es zwei Optionen:
  1. **WASM (Zig oder Rust) im Browser.** Die ha5-Szene nutzt schon Zig/WASM, das lässt sich wiederverwenden. Das bleibt eine einzelne HTML-Datei und funktioniert auch im ZIP ohne Server.
  2. **Lokaler Server in Rust oder Zig**, der den Zustand per WebSocket streamt. Das geht nur, weil auf dem eigenen Laptop präsentiert wird, und es macht die ZIP-Abgabe komplizierter.
  → Ich bevorzuge WASM.
- Kamerafahrt: Keyframes und Spline mit festen Haltezeiten. Debug-Modus mit OrbitControls.

## Offene Punkte

- [x] **p5.js vs. Three.js:** Der Dozent hat mündlich gesagt, der Tech-Stack ist egal → Three.js.
- [x] Repo verlinkt und ausgewertet (siehe „Das Original“)
- [x] Frühe JS-Version: Es gibt keinen Code. Sie wird nach der Beschreibung nachgebaut (siehe Station 1).
- [x] JS-Version: 2022.
- [x] Diagramme gehören zu Station 1 (JS-Version).
- [ ] Sollen Station 1 und 2 den Originalcode bzw. die Originallogik nachbauen oder nur stilistisch zitieren?
- [x] Kein Räuber. Nur nachfragen, ob der Bewertungspunkt „Flucht/Jagd“ trotzdem gilt.
- [ ] Wie genau sieht das Vergleichsbild am Ende aus?
- [ ] Bachelorarbeit als eigene Station oder nur im Vortrag erwähnen?

## Nächster Schritt

Ein grober Prototyp mit drei Stationen als Platzhalter (Station 3 schon mit der Ameise aus `ant-studio/`) und mit der Kamerafahrt. So lässt sich die Dramaturgie testen, bevor es an die Details geht.

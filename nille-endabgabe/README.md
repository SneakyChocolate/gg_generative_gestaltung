# Natural Selection – vier Jahre in einer Szene

Abschlussarbeit Generative Gestaltung. Eine Three.js-Szene mit einer Kamerafahrt von knapp zweieinhalb Minuten, ohne Interaktion. Unterstützt wird nur Chrome: `dist/index.html` doppelt anklicken.

## 1. Idee

> **ENTWURF – bitte in eigenen Worten überarbeiten.**

Ich zeige die Entwicklung meines Projekts „Natural Selection“ an drei Stationen. In allen läuft dasselbe Grundprinzip: Ameisen suchen Futter, legen Pheromonspuren, hungern, vermehren sich und vererben ihre Gene. Was sich von Station zu Station ändert, ist vor allem, wie viel Welt man davon sieht.

**Station 1 (2022):** flache Kreise, 50 Ameisen, Liniendiagramme. Die Kolonie ist bewusst schlecht ausbalanciert und stirbt aus.

![Station 1: grüne Fläche mit Nest, wenigen Ameisen als weißen Kreisen und drei Diagrammen](readme/station1.jpg)

**Station 2 (2024):** 500 Ameisen zum Start, drei Pheromonfarben, Straßen.

![Station 2: Draufsicht auf das Nest mit sternförmigen Pheromonstraßen zu den Futterquellen](readme/station2.jpg)

**Station 3 (heute):** dieselbe Kolonie am selben Ort, als 3D-Ameisen auf Erde.

![Station 3: Nahaufnahme einer Ameise auf dem Erdboden](readme/station3.jpg)

## 2. Ausgangsmaterial

> **ENTWURF – bitte in eigenen Worten überarbeiten.**

Mein Ausgangsmaterial ist mein eigenes Projekt Natural Selection.

- **2022:** eine erste Version in JavaScript. Ihr Code ist nicht erhalten. Station 1 ist aus der Erinnerung nachgebaut.
- **2024:** eine Version mit Java-Server und Canvas-Anzeige im Browser: <https://github.com/SilentNille/natural-selection>. Station 2 ist ein Nachbau in JavaScript, der Java-Code läuft hier nicht.
- **Heute:** Station 3 in Three.js.

**Was bleibt:** Nest und Futterquellen, die drei Pheromonsorten (blau, weiß, grün), die Berufe mit ihren Farben (Porter, Vision Scout, Speed Scout) und die Gene Tempo, Sichtweite und „Torkeln“ (die letzten beiden mit denselben Wertebereichen wie damals).

**Was sich ändert:** Die Pheromone sind kein Haufen einzelner Kreise mehr, sondern ein Raster mit 256 × 256 Zellen. Die Gene werden vererbt, ein Gen für Größe ist dazugekommen, und in Station 3 sieht man die Gene am Körper.

## 3. Regelsystem

![Regelkreis: Gene steuern die Ameise, die Ameise legt Spuren und liest sie, holt Futter, bringt es ins Nest, dort entstehen Kinder mit mutierten Genen, hungrige Ameisen sterben](readme/regeln.svg)

1. Jede Ameise läuft vorwärts und schwankt dabei zufällig, je nach Gen „Torkeln“ mehr oder weniger.
2. Drei Fühler (links, vorn, rechts) lesen die Spuren, und die Ameise dreht zur stärkeren Seite; Futter in ihrer Sichtweite steuert sie direkt an.
3. Beim Suchen legt sie eine blaue Spur, mit Futter eine weiße, und Späherinnen markieren gefundenes Futter grün.
4. Die Spur wird schwächer, je länger der letzte Besuch bei Nest oder Futter her ist, sie verläuft und verblasst.
5. Suchende folgen Weiß und Grün, Trägerinnen folgen Blau, und weil viele Ameisen dieselbe Spur verstärken, entstehen Straßen ohne Plan.
6. Nur Porter tragen Futter ins Nest, und große Ameisen tragen und fressen mehr auf einmal. Wer Futter trägt oder satt ist, läuft direkt zum nächsten Nesteingang und verschwindet darin.
7. Leben kostet Energie: Größe und Tempo kosten am meisten, eine Last macht das Laufen teurer, Sicht kostet ein wenig, und nachts außerhalb des Nests ist alles doppelt so teuer.
8. Ein Tag dauert 6 Sekunden, der letzte Teil davon ist Nacht (in Station 1 35 %, in der Kolonie je nach Startwert 20 bis 50 %), dann gibt es keine Spuren und keine Futtersuche, und wer das Nest sieht, geht hinein und bleibt bis zum Morgen. In Station 3 sieht man die Nacht: Das Licht wird dunkler und kühler und wechselt mit weicher Dämmerung zurück zum Tag.
9. Bei Tagesanbruch werden die Ameisen im Nest aus dem Vorrat gefüttert, und wer genug Energie hat, bekommt ein Kind, das die Gene mit kleiner Abweichung erbt (beim Beruf wird mit 50 % neu gewürfelt).
10. Wer keine Energie mehr hat, verhungert, und wer zu alt ist (8 bis 12 Tage), stirbt ebenfalls.
11. Ameisen laufen nicht durcheinander hindurch: Wer sich entgegenkommt, weicht zur selben Seite aus, wer hinter einer langsameren läuft, bremst, und wer etwas trägt, wird weniger zur Seite geschoben.

Station 1 nutzt denselben Code mit anderen Werten: Die Ameisen legen Spuren, folgen ihnen aber nicht, das Leben kostet viel mehr Energie und sie werden höchstens etwa 7 Tage alt. Deshalb stirbt die Kolonie nach 5 bis 7 Tagen (gemessen mit den Startwerten 1 bis 8) und beginnt von vorn.

Station 2 und 3 sind **eine einzige Simulation**, nur zweimal verschieden gezeichnet. In beiden weichen die Ameisen Steinen und Pflanzen aus. Station 1 kennt weder Nesteingänge noch das Ausweichen, und Größe bringt dort keinen Vorteil.

### Veränderung über die Zeit

Während die Kamera bei Station 1 ist, rechnet die Kolonie im Zeitraffer bis Tag 32 vor. Auf langsamen Rechnern kommt sie nicht ganz so weit, damit das Bild flüssig bleibt. So sind bei Station 2 die Straßen schon da. Die Gene verschieben sich in dieser Zeit, und wie stark, hängt von der Welt des Durchlaufs ab. Gemessen mit 100 Startwerten bis Tag 45 (Änderung des Mittelwerts in Prozent des Genbereichs):

| Gen | kleinste bis größte Änderung | im Mittel |
|---|---|---|
| Tempo | −1 bis +38 % | +18 % |
| Torkeln | −31 bis −10 % | −22 % |
| Größe | −11 bis +22 % | +8 % |
| Sichtweite | −32 bis +14 % | −8 % |
| *Kontrollgen ohne Wirkung* | −16 bis +32 % | +1 % |

Keine dieser Richtungen ist irgendwo vorgegeben. Mehr Tempo bringt mehr Futter. Bei der Größe gibt es ein Für und Wider: Große Ameisen tragen und fressen mehr, brauchen aber mehr Energie. Wo Laufen billig ist, werden sie deutlich größer (im Mittel +12 %), wo es teuer ist, kaum (+4 %).

**Auslese oder Zufall?** Auch ohne Auslese schwanken Mittelwerte in einer kleinen Kolonie. Deshalb erbt jede Ameise zusätzlich ein Gen, das nichts bewirkt. Es ändert sich in einzelnen Durchläufen auch, aber mal in die eine, mal in die andere Richtung, im Mittel fast gar nicht. Die anderen vier Gene verschieben sich im Mittel, dort wirkt also Auslese. Tempo und Torkeln sind am deutlichsten. Bei Größe und Sichtweite kann die Änderung in einem einzelnen Durchlauf auch Zufall sein.

**Vereinfachung:** In der Simulation kann jede Ameise Kinder bekommen. Bei echten Waldameisen legen Königinnen die Eier, die Auslese wirkt dort vor allem auf ganze Völker.

### Welches Gen welchen Körperteil formt (Station 3)

| Gen | Körper | Faktor vom kleinsten bis zum größten Genwert |
|---|---|---|
| Tempo | Beinlänge | 0,7 bis 1,5 |
| Torkeln | Fühlerlänge (ruhige Ameisen haben lange Fühler) | 1,35 bis 0,7 |
| Sichtweite | Augengröße, Kopf leicht mit | Augen 0,6 bis 1,6, Kopf 0,9 bis 1,1 |
| Größe | gesamter Körper | 0,8 bis 1,2 |

Kein Gen, aber sichtbar: Der Hinterleib wird mit der Energie dicker (0,85 bis 1,1), hungrige Ameisen sehen dünn aus. Der Beruf erscheint als Farbakzent. Die Zuordnung ist eine gestalterische Entscheidung.

### Überzeichnung im Schlussbild

Die beiden Ameisen am Ende zeigen den Mittelwert der Gene vom ersten Tag und von einem späten Tag der Kolonie. Der Abstand jedes Mittelwerts von der Mitte des Genbereichs ist dabei verdreifacht, wie in einer Karikatur: `t' = clamp(0.5 + 3 · (t − 0.5), 0, 1)`. Ohne das wäre der Unterschied kaum zu sehen. Die linke, etwas mattere Ameise ist die Vorfahrin, „Tag N“ nennt den Tag der Nachfahrin. Ist die Kolonie ausgestorben, steht die Vorfahrin allein da.

Im letzten Bild schaut die Kamera von oben: links die flache Darstellung von 2024, daneben klein eine ausgestorbene Station 1, rechts die heutige Welt. Die 3D-Ameisen sind dort **2,5-mal so groß** gezeichnet, damit man sie so gut sieht wie die Punkte links.

### Warum es keinen Räuber gibt

Die Selektion soll allein aus Futter und Hunger entstehen. Das reicht: Die Gene verschieben sich auch ohne Jäger messbar. Ein Räuber wäre ein zweites System neben dem, um das es geht, und glaubwürdig nur mit viel eigener Arbeit an Anatomie und Verhalten.

## 4. Zufall und Gesetz

| Zufällig (aus dem Startwert) | Fest |
|---|---|
| Startgene und Berufe | die Regeln |
| die Welt der Kolonie: Zahl der fernen Futterquellen, Länge der Nacht, Energiekosten des Tempos | alle anderen Zahlenwerte, auch die von Station 1 |
| Lage der Futterquellen, auch beim Nachwachsen | Lage von Nest und Eingängen |
| Torkeln jeder Ameise | Ablauf und Haltepunkte der Kamerafahrt |
| Mutation, Lebensdauer, Reihenfolge beim Füttern | Aufbau der drei Stationen |
| Gelände, Steine, Umgebung, Art und Lage der Pflanzen | Farben und Ameisenmodell |

### Jeder Durchlauf hat seine eigene Welt

Der Startwert setzt drei Lebensbedingungen der Kolonie (Station 2 und 3). Jeder Wert wird gleichverteilt aus einem gemessenen Bereich gezogen, es gibt keine vorbereiteten Varianten.

| Wert | Bereich | Worte im Untertitel |
|---|---|---|
| ferne Futterquellen | 40 bis 70 | karges Jahr / reiches Jahr |
| Nachtanteil des Tages | 20 bis 50 % | kurze Nächte / lange Nächte |
| Energiekosten des Tempos (`C1`) | 0,2 bis 0,4 | leichte Wege / mühsame Wege |

Der Untertitel nennt nur Werte aus dem unteren oder oberen Drittel, sonst heißt es „ein gewöhnliches Jahr“. Er erscheint kurz vor dem Bild mit Vorfahrin und Nachfahrin. Die Regeln bleiben gleich, aber die Selektion wirkt verschieden stark: Wo Laufen teuer ist, lohnt sich ein großer Körper weniger.

Daraus entsteht, was niemand festlegt: wo Straßen verlaufen, wie groß die Kolonie ist, wie die Gene sich entwickeln, welche Ameise die Kamera begleitet und wie das Schlussbild aussieht. Nach jedem Durchlauf beginnt alles mit einem neuen Startwert.

## 5. Bedienung

**Öffnen:** `index.html` aus dem ZIP in Chrome (im Quellordner: `dist/index.html` nach `npm run build`). Kein Server nötig. Die Fahrt startet von selbst und läuft in einer Schleife.

**Tasten**

| Taste | Wirkung |
|---|---|
| `1` bis `9` | zu einem Haltepunkt springen: 1–2 Station 1, 3 Station 2, 4 Verwandlung, 5–6 Überblick und Nesthügel im Wald, 7–8 Ameisenstraße, 9 einzelne Ameise |
| `D` | zwischen Kamerafahrt und freier Kamera (Maus) wechseln |
| `P` | Kamerafahrt anhalten (die Simulation läuft weiter) |
| `M` | Verwandlung von 2D nach 3D auslösen oder zurücksetzen |
| `F` | Anzeige für Leistungswerte |
| `B` | 10 Sekunden Leistungsmessung |
| `C`, `E` | Werkzeuge zum Bauen der Kamerafahrt: Haltepunkt einfügen, Fahrt kopieren |

Wer gleich am Anfang springt, überspringt den Zeitraffer und sieht eine junge Kolonie mit schwachen Straßen.

**Parameter in der Adresszeile**

| Parameter | Wirkung |
|---|---|
| `?seed=123` | erster Durchlauf mit festem Startwert. Jeder Startwert steht in der Konsole (`Cmd+Option+J`) |
| `?debug` | freie Kamera und Regler für die Verwandlung |
| `?bench=10&label=name` | Leistungsmessung, Ergebnis in der Konsole |
| `?soak` | Zugriff für den Dauertest (`tools/soak.mjs`) |

**Aus dem Quellcode:** `npm install`, dann `npm run dev`, `npm run build` oder `npm test`.

## 6. Technik

- Three.js 0.160.0, gebaut mit Vite und `vite-plugin-singlefile` zu einer einzigen HTML-Datei.
- Die Simulation ist reines JavaScript mit Typed Arrays, ohne Three.js und mit eigenem Zufallsgenerator: Gleicher Startwert und gleiche Hindernisse ergeben denselben Verlauf. Fester Takt von 30 Schritten pro Sekunde.
- Die Ameisen in Station 3 sind instanziert, in zwei Detailstufen; die nah gezeigte Ameise ist das volle Modell. In Kurven biegt sich der Körper: Der Kopf dreht voraus, der Hinterleib schwingt gefedert nach. Über Unebenheiten gleitet der Körper gefedert hinweg, und mit Futter läuft eine Ameise tiefer.
- Gras, Sauerklee und Farn sind im Code gebaut. Ein langsames Rauschen steht für Feuchtigkeit und entscheidet, was wo wächst. Die Adern der großen Blätter wachsen nach einer Regel: Sie streben zu zufällig verteilten Punkten im Blatt, und jeder Durchlauf hat sein eigenes Muster.
- Fällt die Bildrate auf einem Bildschirm mit hoher Pixeldichte unter 57 Bilder pro Sekunde, rechnet die Szene mit weniger Pixeln weiter.
- Effekte nur in Station 3: Tiefenunschärfe (trennt die Hauptfigur von der Menge), Umgebungsverdeckung, leichtes Bloom, Licht und Schatten.

**Leistung** auf einem MacBook Pro 16" mit M1 Max, Chrome 159, Fenster 1728 × 996 (Zeichenfläche 2592 × 1494):

- Fünf Minuten am Stück mit zwei Neustarts (26.12.2026): im Mittel 115 Bilder pro Sekunde, schlechteste Sekunde 74 (ohne den Neustart selbst), keine Fehler. Am langsamsten ist das Bild mit Vorfahrin und Nachfahrin.
- Ein Dauertest über 30 Minuten (14 Neustarts, kein Absturz, kein Speicherleck) stammt von einem früheren Stand.
- Beim Neustart steht das Bild etwa eine halbe Sekunde, während es schwarz ist.

## 7. Quellen

**Simulation**

| Quelle | Wofür |
|---|---|
| Jones (2010): Characteristics of pattern formation and evolution in approximations of Physarum transport networks. Artificial Life 16(2) | drei Fühler; Spurfeld, das verläuft und verblasst |
| Sebastian Lague (2021): Coding Adventure: Ant and Slime Simulations | Spurfolgen; Spurstärke sinkt mit der Zeit seit Nest oder Futter |
| Reynolds (1999): Steering Behaviors for Autonomous Characters | Ansteuern von Zielen, zufälliges Wandern |
| Müller & Wehner (1988): Path integration in desert ants, Cataglyphis fortis. PNAS 85(14) | direkter Heimweg |
| Dussutour, Fourcassié, Helbing, Deneubourg (2004): Optimal traffic organization in ants under crowded conditions. Nature 428 | Ausweichen auf vollen Straßen |
| Bender, Müller, Macklin (2017): A Survey on Position Based Dynamics. Eurographics Tutorial | Abstand halten durch Verschieben |
| Wright, Bonser, Chukwu (2000): The size-distance relationship in the wood ant Formica rufa. Ecological Entomology 25(2) | Anregung für den Vorteil großer Ameisen |
| [Kleibersches Gesetz](https://en.wikipedia.org/wiki/Kleiber%27s_law) | Grundverbrauch wächst mit Größe^0,75 |
| Karl Sims (1994): Evolving Virtual Creatures. SIGGRAPH | begrenzte Mutation der Gene |
| [mulberry32](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c), [Box-Muller](https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform), [Fisher-Yates](https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle) | Zufallszahlen, Normalverteilung, Mischen |

**Darstellung und Kamera**

| Quelle | Wofür |
|---|---|
| Wilson (1966): Insect Walking. Annual Review of Entomology 11 | Dreibeingang der Ameisen |
| Reinhardt & Blickhan (2014): Level locomotion in wood ants. Journal of Experimental Biology 217(13) | der Körper bewegt sich beim Laufen kaum auf und ab |
| Zhang, Bang, Levin, Jacobson (2020): Complementary Dynamics. ACM TOG 39(6), SIGGRAPH Asia | Idee: Kopf und Hinterleib schwingen in Kurven nach, zusätzlich zum Laufzyklus |
| Barré-Brisebois & Bouchard (2011): Approximating Translucency. GDC | durchscheinendes Licht in Ameisen und Blättern |
| Green (2004): Real-Time Approximations to Subsurface Scattering. GPU Gems, Kap. 16 | weiches Licht auf den Beeren |
| Runions, Fuhrer, Lane, Federl, Rolland-Lagan, Prusinkiewicz (2005): Modeling and visualization of leaf venation patterns. ACM TOG 24(3), SIGGRAPH | Wachstum der Blattadern |
| Vogel (1979): A better way to construct the sunflower head. Mathematical Biosciences 44 | Anordnung der Beerenkügelchen |
| Inigo Quilez, Artikel zu [fBM](https://iquilezles.org/articles/fbm/), [Domain Warping](https://iquilezles.org/articles/warp/), [Value Noise](https://iquilezles.org/articles/morenoise/), [Fog](https://iquilezles.org/articles/fog/) | Gelände und Dunst |
| Bridson (2007): Fast Poisson Disk Sampling in Arbitrary Dimensions. SIGGRAPH Sketches | natürliche Verteilung von Steinen und Streu |
| Yuksel, Schaefer, Keyser (2011): Parameterization and applications of Catmull-Rom curves. CAD 43(7) | Kameraweg |
| [Gustafsson (2018): Bokeh depth of field in a single pass](https://blog.voxagon.se/2018/05/04/bokeh-depth-of-field-in-single-pass.html) | Tiefenunschärfe |
| Jimenez (2014): Next Generation Post Processing in Call of Duty: Advanced Warfare. SIGGRAPH | Tiefenunschärfe ohne sichtbare Ringe |
| Valient (2008): Stable Rendering of Cascaded Shadow Maps. ShaderX6 | ruhige Schatten bei bewegter Kamera |

**Wiederverwendeter Code:** Rauschfunktionen, Steine, Kameraweg und Leistungsanzeige stammen aus der Übung HA5, das Ameisenmodell aus meinem Werkzeug `ant-studio`. Die Dateien nennen ihre Herkunft im Kopf.

## 8. Was gegenüber dem Original neu ist

- **Die natürliche Selektion ist zum ersten Mal vollständig.** Im Original von 2024 waren Tageszyklus, Hunger, Fortpflanzung und Mutation noch offen.
- Die Kolonie passt sich an, und man sieht es am Körper der Ameisen.
- Ein Pheromonfeld statt einzelner Pheromon-Objekte.
- 3D-Welt mit eigenem Ameisenmodell, Gelände, Nesthügel, Beeren, Samen und Waldpflanzen.
- Eine Kamerafahrt, die die Entwicklung als eine Szene erzählt.

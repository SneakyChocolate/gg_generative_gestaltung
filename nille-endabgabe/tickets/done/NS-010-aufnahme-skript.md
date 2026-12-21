# NS-010 Aufnahme-Skript ins Projekt

Meilenstein: M1 · Kategorie: infra · Priorität: P1 · Größe: S · Bearbeiter: agent · Abhängig von: NS-001

## Ziel

`node tools/record.mjs 70 videos/m1.mp4` nimmt die laufende Szene als MP4 auf. Jeder Meilenstein endet mit so einem Video.

## Kontext

`../demo.mp4` wurde schon so erzeugt: Playwright steuert das installierte Google Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`), `recordVideo` schreibt WebM, ffmpeg (`/opt/homebrew/bin/ffmpeg`) wandelt in H.264. Die von Playwright gecachten Browser passten nicht zur npm-Version. Darum `executablePath` auf das System-Chrome setzen.
Bekannt: headless mit Software-GL ≈ 25 fps. Reicht für Fortschrittsvideos, nicht für Performance-Aussagen.

## Umsetzung

- `playwright` als devDependency.
- `tools/record.mjs <sekunden> <ausgabe.mp4> [url]`: Default-URL `http://localhost:5173/?seed=1`, Viewport 1280×720, Konsolenfehler und `pageerror` ausgeben, nach Ende WebM → MP4 (`-c:v libx264 -pix_fmt yuv420p -crf 23`), WebM löschen.
- Zusätzlich ein Kontaktbogen: 6 Standbilder gleichmäßig verteilt als `<ausgabe>.png` (ffmpeg `hstack`/`vstack`), zum schnellen Review ohne Video.
- `videos/` in `.gitignore`.

## Dateien

Neu: `tools/record.mjs`. Geändert: `package.json`, `.gitignore`.

## Fertig, wenn

- [x] Bei laufendem `npm run dev` entsteht ein abspielbares MP4 plus Kontaktbogen
- [x] Seitenfehler werden im Terminal ausgegeben

## Ergebnis

Dateien: `tools/record.mjs` (neu), `package.json` (`playwright` ^1.66.1 als devDependency, dazu `package-lock.json`), `.gitignore` (`videos/`).

Geprüft:

- `node tools/record.mjs 6 videos/test.mp4` bei laufendem Dev-Server, Dauer ca. 10 s. Ergebnis: `videos/test.mp4` und `videos/test.png`. Laut `ffprobe`: h264, yuv420p, 1280×720, 6,84 s, 170 Frames (also ca. 25 fps). Mit `ffmpeg -f null` ohne Fehler komplett dekodiert. Der Kontaktbogen zeigt 6 Kacheln im 3×2-Raster mit der grauen Bodenplatte.
- Fehlerausgabe: Mit einer `data:`-URL, die `console.error('kaputt')` und `throw new Error('boom')` auslöst, erscheinen `console error: kaputt` und `pageerror: boom` im Terminal.
- Testdateien danach gelöscht.

Offen / Hinweise:

- Der Kontaktbogen nutzt den ffmpeg-Filter `tile=3x2` statt `hstack`/`vstack`. Ergebnis ist dasselbe, braucht aber nur einen Aufruf. Die Bilder werden über die echte MP4-Dauer verteilt (per `ffprobe`).
- Ausgegeben werden nur Konsolenmeldungen vom Typ `error`. Derzeit kommt bei jedem Lauf ein 404 für `/favicon.ico`. Das ist harmlos und ließe sich mit einem Favicon oder `<link rel="icon" href="data:,">` in `index.html` abstellen.
- Das Video läuft etwas länger als angegeben, weil das Laden der Seite mit aufgenommen wird.

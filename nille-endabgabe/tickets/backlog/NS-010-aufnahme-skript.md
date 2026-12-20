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

- [ ] Bei laufendem `npm run dev` entsteht ein abspielbares MP4 plus Kontaktbogen
- [ ] Seitenfehler werden im Terminal ausgegeben

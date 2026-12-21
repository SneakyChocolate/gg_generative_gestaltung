# NS-001 Vite-Projekt und Ordnerstruktur

Meilenstein: M1 · Kategorie: infra · Priorität: P0 · Größe: S · Bearbeiter: agent · Abhängig von: –

## Ziel

`npm run dev` zeigt eine leere Three.js-Szene, `npm run build` erzeugt eine einzelne `dist/index.html`.

## Kontext

`nille-endabgabe/index.html` existiert, ist aber leer (0 Byte). `demo.html`, `mockups/` und `ant-studio/` bleiben unangetastet und laufen weiter über ihre CDN-Importmaps.

## Umsetzung

1. `package.json` in `nille-endabgabe/` mit `"type": "module"` und den Scripts `dev`, `build`, `preview`, `test` (`node --test src/sim/`).
2. Abhängigkeiten: `three@0.160.0` (exakt pinnen), dev: `vite`, `vite-plugin-singlefile`.
3. `vite.config.js`: `plugins: [viteSingleFile()]`, `build.assetsInlineLimit` hoch genug, dass alles inline landet.
4. `index.html` mit `<canvas>`-freiem Body und `<script type="module" src="/src/main.js">`.
5. `src/main.js`: Renderer, Szene, Kamera, ein grauer Boden, Resize-Handler. `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`.
6. Leere Ordner laut CONTEXT.md anlegen (nur die, die `main.js` braucht. Der Rest entsteht mit den Tickets).
7. `.gitignore`: `node_modules/`, `dist/`.

Imports im Code: `import * as THREE from 'three'` und `three/addons/...` (die npm-Exports von three 0.160 bilden `three/addons/*` auf `examples/jsm/*` ab).

## Dateien

Neu: `package.json`, `vite.config.js`, `.gitignore`, `src/main.js`. Geändert: `index.html`.

## Fertig, wenn

- [x] `npm run dev` zeigt die Szene ohne Konsolenfehler
- [x] `npm run build` erzeugt genau eine Datei `dist/index.html`
- [x] `dist/index.html` per Doppelklick (`file://`) geöffnet zeigt dieselbe Szene
- [x] `demo.html` läuft weiter

## Quellen

- https://vitejs.dev/guide/
- https://github.com/richardtallent/vite-plugin-singlefile

## Ergebnis

- `package.json` (three 0.160.0 exakt, vite ^8, vite-plugin-singlefile ^2), `vite.config.js`, `.gitignore`, `index.html`, `src/main.js`.
- `npm run build` → nur `dist/index.html` (457 kB, 114 kB gzip).
- Geprüft mit Playwright + System-Chrome: `file://…/dist/index.html`, `localhost:5173/` und `localhost:5173/demo.html` rendern, keine Seitenfehler (einziger 404 = fehlendes favicon).

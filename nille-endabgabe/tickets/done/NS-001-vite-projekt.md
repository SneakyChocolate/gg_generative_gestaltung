# NS-001 Vite project and folder structure

Milestone: M1 · Category: infra · Priority: P0 · Size: S · Assignee: agent · Depends on: –

## Goal

`npm run dev` shows an empty Three.js scene, `npm run build` produces a single `dist/index.html`.

## Context

`nille-endabgabe/index.html` exists but is empty (0 bytes). `demo.html`, `mockups/` and `ant-studio/` stay untouched and keep running via their CDN import maps.

## Implementation

1. `package.json` in `nille-endabgabe/` with `"type": "module"` and the scripts `dev`, `build`, `preview`, `test` (`node --test src/sim/`).
2. Dependencies: `three@0.160.0` (pin exactly), dev: `vite`, `vite-plugin-singlefile`.
3. `vite.config.js`: `plugins: [viteSingleFile()]`, `build.assetsInlineLimit` high enough that everything ends up inline.
4. `index.html` with a `<canvas>`-free body and `<script type="module" src="/src/main.js">`.
5. `src/main.js`: renderer, scene, camera, a grey ground plane, resize handler. `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`.
6. Create empty folders per CONTEXT.md (only those `main.js` needs. The rest is created with the tickets).
7. `.gitignore`: `node_modules/`, `dist/`.

Imports in code: `import * as THREE from 'three'` and `three/addons/...` (the npm exports of three 0.160 map `three/addons/*` to `examples/jsm/*`).

## Files

New: `package.json`, `vite.config.js`, `.gitignore`, `src/main.js`. Changed: `index.html`.

## Done when

- [x] `npm run dev` shows the scene without console errors
- [x] `npm run build` produces exactly one file `dist/index.html`
- [x] `dist/index.html` opened by double-click (`file://`) shows the same scene
- [x] `demo.html` keeps running

## Sources

- https://vitejs.dev/guide/
- https://github.com/richardtallent/vite-plugin-singlefile

## Result

- `package.json` (three 0.160.0 exact, vite ^8, vite-plugin-singlefile ^2), `vite.config.js`, `.gitignore`, `index.html`, `src/main.js`.
- `npm run build` → only `dist/index.html` (457 kB, 114 kB gzip).
- Checked with Playwright + system Chrome: `file://…/dist/index.html`, `localhost:5173/` and `localhost:5173/demo.html` render, no page errors (only 404 = missing favicon).

# NS-024 Submission build, test early

Milestone: M3 · Category: infra · Priority: P0 · Size: S · Assignee: agent · Depends on: NS-022

## Goal

Make sure the current state runs as a single HTML file by double-click before station 3 brings textures, models and possibly workers/WASM.

## Context

The submission is a ZIP (max. 100 MB). The lecturer probably opens it by double-click. Under `file://` ES modules with separate files fail, as do `fetch()` of local files and normal workers. Therefore `vite-plugin-singlefile` (NS-001). What comes later must work inline:

- Worker: `import SimWorker from './sim.worker.js?worker&inline'`
- WASM: embed as Base64, `WebAssembly.instantiate(bytes)` instead of `instantiateStreaming(fetch(...))`
- Images/textures: as data URL (`assetsInlineLimit`) or procedural

## Implementation

1. `npm run build`, open `dist/index.html` via `file://` in Chrome, Firefox and Safari.
2. Check the console for errors, let it run for 60 s.
3. Note the file size.
4. Add the findings and the rules above as a section "Submission rules" in `CONTEXT.md`, if anything new comes up.

## Done when

- [x] Runs in all three browsers via `file://` without console errors
- [x] Size of `dist/index.html` in the result

## Result

Status: commit 72d0460 (station 1 and 2 real, station 3 placeholder). No code change was needed.

**Build:** `npm run build` → `dist/index.html` 495.8 kB (gzip 127.1 kB), 20 modules, one inline `<script type="module">`, no external references except `href="data:,"` for the favicon.

**Checked:** 60 s each via `file://`, console on `error`/`warn`, page errors and failed requests monitored.

| Browser | Method | Errors/warnings | Canvas | Frames |
|---|---|---|---|---|
| Chrome 159 | Playwright, system Chrome with GPU, `dist/index.html` directly | 0 | yes, 1200×800 | 131 rAF/s |
| Firefox 162 | normal Firefox, own temp profile | 0 | yes | ~80/s |
| Safari 27.2 | normal Safari via `open -a Safari` | 0 | yes | ~59/s |

Firefox and Safari could not be automated directly (no geckodriver; in Safari the German-labelled setting „Entfernte Automatisierung erlauben“ (Allow remote automation) is off). Therefore a copy of the build ran there, with a probe script inserted at the front: it catches `error`, `unhandledrejection`, `console.error`/`console.warn`, counts frames and sends this every 5 s to a local Node server. The bundle content is identical. Scripts: `/private/tmp/claude-502/s/602680381027/scratchpad/ns024.mjs` and `/private/tmp/claude-502/s/602680381027/scratchpad/ns024-probe.mjs`, screenshot: `/private/tmp/claude-502/s/602680381027/scratchpad/ns024-chrome.png`.

By default Safari delivers rAF at 60 Hz, not 120 Hz. This is not a `file://` problem. For the presentation use Chrome anyway.

**CONTEXT.md:** new section "Submission rules" („Abgabe-Regeln“) with the inline rules for workers, WASM and textures.

**Open:** Check again once station 3 brings textures/models, and if workers (NS-025) or WASM (NS-026) come.

# NS-010 Recording script in the project

Milestone: M1 · Category: infra · Priority: P1 · Size: S · Assignee: agent · Depends on: NS-001

## Goal

`node tools/record.mjs 70 videos/m1.mp4` records the running scene as MP4. Every milestone ends with such a video.

## Context

`../demo.mp4` was already created this way: Playwright controls the installed Google Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`), `recordVideo` writes WebM, ffmpeg (`/opt/homebrew/bin/ffmpeg`) converts to H.264. The browsers cached by Playwright did not match the npm version. Therefore `executablePath` is set to the system Chrome.
Known: headless with software GL ≈ 25 fps. Good enough for progress videos, not for performance statements.

## Implementation

- `playwright` as devDependency.
- `tools/record.mjs <sekunden> <ausgabe.mp4> [url]`: default URL `http://localhost:5173/?seed=1`, viewport 1280×720, print console errors and `pageerror`, after the end convert WebM → MP4 (`-c:v libx264 -pix_fmt yuv420p -crf 23`), delete the WebM.
- Additionally a contact sheet: 6 still images evenly spaced as `<ausgabe>.png` (ffmpeg `hstack`/`vstack`), for quick review without video.
- `videos/` in `.gitignore`.

## Files

New: `tools/record.mjs`. Changed: `package.json`, `.gitignore`.

## Done when

- [x] With `npm run dev` running, a playable MP4 plus contact sheet is created
- [x] Page errors are printed in the terminal

## Result

Files: `tools/record.mjs` (new), `package.json` (`playwright` ^1.66.1 as devDependency, plus `package-lock.json`), `.gitignore` (`videos/`).

Verified:

- `node tools/record.mjs 6 videos/test.mp4` with the dev server running, duration about 10 s. Result: `videos/test.mp4` and `videos/test.png`. According to `ffprobe`: h264, yuv420p, 1280×720, 6.84 s, 170 frames (so about 25 fps). Fully decoded with `ffmpeg -f null` without errors. The contact sheet shows 6 tiles in a 3×2 grid with the grey ground plate.
- Error output: with a `data:` URL that triggers `console.error('kaputt')` and `throw new Error('boom')`, `console error: kaputt` and `pageerror: boom` appear in the terminal.
- Test files deleted afterwards.

Open / notes:

- The contact sheet uses the ffmpeg filter `tile=3x2` instead of `hstack`/`vstack`. The result is the same, but it needs only one call. The images are distributed over the real MP4 duration (via `ffprobe`).
- Only console messages of type `error` are printed. Currently every run produces a 404 for `/favicon.ico`. This is harmless and could be silenced with a favicon or `<link rel="icon" href="data:,">` in `index.html`.
- The video runs slightly longer than specified, because loading the page is included in the recording.

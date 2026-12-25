# NS-088 Finale: ancestor and descendant

Milestone: M6 · Category: director · Priority: P1 · Size: M · Assignee: agent · Depends on: NS-039, NS-084, NS-085

## Goal

Two detailed ants stand face to face in front of the nest entrance: the average ant of the first day and the average ant of today. Selection becomes visible as a body, without a chart. Different in every run.

## Context

`stats.meanSpeed`, `meanSight`, `meanDrunk`, `meanSize` hold one value per day. Index 0 is the ancestor, the last index the descendant. The body comes from `formOf` (NS-084).
Without exaggeration the difference is only about 15 % in leg length, so it is doubled for this image and stated openly in the README, like a caricature.

## Implementation

- Build both models with `createAnt`, spread over several frames (see NS-039), before the camera arrives.
- Place them on the flat spot in front of the main entrance (NS-085), slightly turned towards the camera, idle animation of the studio (antennae, breathing, small steps). The colony keeps walking around them.
- Ancestor slightly desaturated and dusty, descendant in full colour.
- Subtitle: „Tag 1“ and „Tag N“ with the real day number. No further text.
- If the colony has died out: only the ancestor stands there, subtitle „Tag 1“. This is a valid ending too.
- Free both models on restart with `dispose()`.

## Formulas

`t' = clamp(0.5 + 2 · (t − 0.5), 0, 1)` per gene, with `t` = position of the mean in the gene range.

## Files

New: `src/director/ancestors.js`. Changed: `src/director/path.json`, `src/director/overlay.js`.

## Done when

- [ ] Test person names at least one difference without help
- [x] Two seeds: different pairs
- [x] No frame longer than 20 ms while building
- [x] Extinct colony tested

## Result

The ancestor (dusty) and the descendant stand face to face in front of the main entrance, with „Tag 1“ and „Tag N“ under them. The crowd walks around them.

**Files**
- New `director/ancestors.js`: means to form (`t'` doubled), two studio models, idle pose, dust, reveal, `dispose`.
- `director/path.json`: the finale keyframe is now a close-up with anchor `ancestors` (relative to the ground of the flat spot), `dof` 0.6.
- `director/overlay.js`, `index.html`: a subtitle can be two labels, one under each ant.
- New `README.md`: states the doubling (there was no README yet).
- Beyond the ticket list: `station3/hero.js` (build, upload and hair detail moved into `createStudio`, used by hero and pair), `station3/index.js` (wiring), `director/camera.js` (start of the build, anchor, subtitle), `station3/crowd.js` (ants are pushed out of a circle around the pair, render only, the sim is unchanged).

**Decisions**
- The build starts with the walk-on, after the hero is done, 3 ms per frame. The pair appears once built if its spot is off screen, at the latest when the camera starts towards it.
- „Tag N“ is the day of the data shown, taken at the start of the build. The colony is a few days further when the camera arrives.
- Dust is changed material colours, not extra shader code: new programs stalled a frame by about 40 ms on first draw.
- Both ants have a normal gaster and the porter tint; only the genes differ.
- Extinct: the ancestor keeps its place on the left.

**Checked** (M1 Max, real Chrome with Metal)
- Visible window 1728x997, pixel ratio 1.5, 120 Hz, seeds 1, 3, 5: build of both models takes 1.5 s, longest frame 18.6 ms, none over 20 ms.
- Finale shot: 66 to 69 fps (p99 about 23 ms, 10 to 14 of about 400 frames over 20 ms). Same shot with the pair hidden, seed 1: 79 fps, none over 20 ms.
- Seeds 1 and 5 give different means (speed day 1 to day 32: 90.9 to 99.8 and 88.1 to 102.8; size 1.00 to 0.97 and 1.00 to 0.93). Screenshots `tickets/img/NS-088-seed1.png`, `NS-088-seed5.png`.
- Extinct colony (all agents removed): only the ancestor, only „Tag 1“, no errors. `tickets/img/NS-088-extinct.png`.
- 6 restarts: 32 geometries and 30 textures after each (359 geometries with the pair), 46 programs.
- `npm test` 35/35, `vite build` gives one `dist/index.html`; over `file://` both labels appear, no errors.

**Open**
- Test person: not done.
- Between seeds the pairs differ only slightly to the eye. Within a pair, legs, antennae and colour are visible; the dust colour is the most obvious difference and could distract from the body.
- The finale shot is the slowest of the ride. If it shows, lower the hair detail of the two ants or the AO.
- Not from this ticket: the hero build still has single frames of about 40 ms (also on the commit before this ticket).
- Crowd ants sliding along the circle can slip their feet a little.

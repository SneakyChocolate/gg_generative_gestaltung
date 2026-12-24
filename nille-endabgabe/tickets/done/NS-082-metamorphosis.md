# NS-082 Metamorphosis: station 2 becomes station 3

Milestone: M5 · Category: director · Priority: P0 · Size: L · Assignee: agent · Depends on: NS-081, NS-083, NS-043

## Goal

The centrepiece of the work. Seen from above, a wave runs outwards from the nest. Where it passes, circles become ants, glowing trails become trodden paths and the flat plane rises into soil. No cut, no fade: the colony keeps walking the whole time.

## Context

Replaces the camera move from plate 2 to plate 3. Meaning: nothing about the rules changes, only the world around them. Possible because both renderers read the same sim (NS-081).
The same mask is used again in the final image (NS-052), where the wave stops halfway.

## Implementation

1. `src/render/morph.js`: one weight `w` per point, 0 = flat 2024, 1 = today. Export it as a JS function and as a GLSL chunk with shared uniforms (`uFront`, `uBand`, `uSplit`), so that every material uses the same wave.
2. **Ground:** only the terrain mesh is drawn, the station 2 floor plane is hidden.
   - Vertex: `y *= w`, normal mixed towards `(0, 1, 0)` by `1 − w`.
   - Fragment: after lighting, `mix(flatColor, litColor, w)`. `flatColor` = the station 2 pixel texture (mind its flipped rows) plus chunk grid. Detail normals and trail darkening also × `w`.
3. **Ants:** disc scale × `(1 − w)`, 3D ant scale × `w` with a slight overshoot (`1 + 0.15·sin(π·w)`), evaluated per ant in JS. Ant height = `heightAt · w`.
4. **Food, nest, rocks, needles, plants:** same scale rule, per instance. Nest disc becomes the mound (NS-085), pallet discs become berries (NS-086), rock discs become rocks.
5. **Light:** shadow strength follows the average of `w`. As soon as NS-044 exists, the grading uniform `uFilmic` does too.
6. **Timing:** `uFront` runs from the nest to the corner of the plate in 8 s with ease-in-out. The director starts it (`morph.start()`), the camera stays still from above for the first half and then begins to descend.
7. Debug: slider for `uFront`, so that every state can be frozen and inspected.

## Formulas

`w(p) = smoothstep(uFront, uFront − uBand, |p − nest|)`, `uBand = 2.5` units, `uFront` from `0` to `15·√2 + uBand`. At `uFront = 0` force `w = 0` everywhere.

## Files

New: `src/render/morph.js`. Changed: `src/render/station2.js`, `src/render/station3/*`, `src/main.js`.

## Done when

- [x] At `w = 0` the picture matches plain station 2 (screenshot comparison)
- [x] At `w = 1` the picture matches plain station 3
- [x] Frozen at half: wave edge is clean, no holes, no floating ants, no z-fighting
- [ ] Video of the 8 seconds, ≥ 60 fps on the presentation laptop
- [ ] Philipp has approved the timing

## Result

Video `tickets/img/NS-082-wave.mp4`, half state `tickets/img/NS-082-half.png`. M runs the wave and resets it; `?debug` shows the slider for `uFront`.

- 60 fps without a dropped frame on the development machine (1600 x 900, max 16.8 ms). Presentation laptop not measured.
- Open: the camera descent in the second half belongs to the director (NS-040/041). `uSplit` comes with NS-052.
- Shadows fade with the ground colour per point; there is no separate global shadow strength.

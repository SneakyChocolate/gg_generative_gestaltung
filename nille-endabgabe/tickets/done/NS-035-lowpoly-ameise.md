# NS-035 Low-poly ant for the crowd

Milestone: M4 · Category: render-s3 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-009

## Goal

A single `BufferGeometry` of an ant with ≤ 800 triangles, drawn hundreds of times in an `InstancedMesh`. It has the attributes that the walk animation (NS-036) and the gene coloring (NS-037) need.

## Context

The detailed model (`../ant-studio/ant-v2.js`, `createAnt`) is for the hero ant (NS-039) and too heavy for the crowd. Take proportions and colors from the preset `'Rote Waldameise'` in `../ant-studio/ant.js` (`PRESETS`), so that crowd and hero are the same species.
Convention: forward axis +x, up +y, length ~1 in model units (scaled in NS-037).

## Implementation

- Body: head, mesosoma, petiole, gaster as ellipsoids (`SphereGeometry` with few segments, scaled). Leave out the mandibles.
- 6 legs: two cylinders each (femur angled outward and up, tibia down to `y = 0`). Root (coxa) at the mesosoma.
- 2 antennae: scape + flagellum, two cylinders each.
- All parts merged into one geometry with `mergeGeometries`. Per vertex:
  - `aPart` (float): 0 head, 1 mesosoma, 2 gaster, 3 leg, 4 antenna
  - `aLimb` (float): −1 body, 0–5 legs in the order L1, L2, L3, R1, R2, R3, 6–7 antennae
  - `aPivot` (vec3): joint point of the limb (coxa or antenna base), `(0, 0, 0)` for the body
  - `color` (vec3): preset color of the part
- Left = −z, right = +z (with forward +x and up +y).

## Files

New: `src/render/station3/antGeometry.js`.

## Done when

- [x] Triangles ≤ 800 (number in the result)
- [x] Test view: one ant large, attributes visible via debug color (`aLimb` as color) → screenshot
- [x] Legs touch `y = 0`, body does not float and does not sink into the ground

## Result

**File:** `src/render/station3/antGeometry.js`, exports `createAntGeometry()` and `LEG_LENGTH` (longest distance coxa–foot, 0.43, for the lifting in NS-036). Front and rear feet sit at x = ±0.38. In NS-036 I moved them further outward so that the middle and rear legs do not cross when swinging.

- Head, mesosoma, petiole and gaster are ellipsoids with the poles on the x-axis. In addition, 6 legs made of femur and tibia (tibia and tarsus in one cylinder down to `y = 0`) and 2 antennae made of scape and flagellum. Mandibles are missing, as the ticket requires. Everything is merged into one indexed geometry with `mergeGeometries`.
- Proportions are taken from `createAnt`, scaled to length 1 (factor ~1/3) and rotated to forward +x. Colors come from `'Rote Waldameise'` (head, meso, gaster, leg). The antennae have the leg color, the petiole has the mesosoma color and `aPart = 1`, because `aPart` has no value of its own for it.
- Attributes: `position`, `normal`, `aPart`, `aLimb`, `aPivot`, `color`. I removed the UVs.

**Checked** with a Playwright script in scratchpad that loads the geometry via the Vite server.

- **620 triangles**, 769 vertices.
- Body from x = −0.60 to 0.38 (length 0.98), antenna tips up to 0.64.
- Lowest point of the legs at y = −0.002 to −0.003. That is the edge of the cylinder cap at the slanted tibia end, i.e. contact with the ground.
- The body's underside is at y = 0.083, the antennae at y ≥ 0.25.
- Screenshot `tickets/img/NS-035-lowpoly-ameise.png`:
  - top left: top view in `aLimb` colors, +x points up. L1 red, L2 yellow, L3 light green on the left (−z), R1–R3 green, cyan, blue on the right, antennae violet and magenta.
  - top middle and right: oblique view in `aLimb` colors and in preset colors.
  - bottom: side view and front view with the line y = 0. All feet stand on the line.

**Open:** no points. Scaling to ~0.2 units comes in NS-037.

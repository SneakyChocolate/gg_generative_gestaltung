# NS-091 Ancestor and descendant differ at a glance

Milestone: M5 · Category: look · Priority: P1 · Size: S · Assignee: agent + human · Depends on: NS-090

## Goal

In the finale a viewer sees without explanation how the body has changed.

## Context

The finale is where the rules become visible. NS-088 result: the dust colour is the most obvious difference and distracts from legs, antennae, head and size.

## Implementation

1. Weaken dust and desaturation in `src/director/ancestors.js` until the bodies can be compared.
2. Turn the pair and the camera so that body length and leg length are seen side on.
3. Only if still too subtle: raise `EXAGGERATION` from 2 and correct README section 3.

## Done when

- [x] Before and after screenshots for two seeds
- [ ] A person who does not know the project names two body differences (human)

## Result

Both ants of the finale are now seen side on and larger, the dust is faint, and the exaggeration went from 2 to 3.

**Files**
- `src/director/ancestors.js`: dust weakened (desaturation 0.45 → 0.3, dust cover 0.18 → 0.05, roughness floor 0.75 → 0.6, clearcoat factor 0.25 → 0.6). The turn of 25° towards the camera is gone, gap 0.17 → 0.16, `EXAGGERATION` 3.
- `src/director/path.json`: pair camera closer, `[0, 0.27, 0.9]` → `[0, 0.235, 0.74]`.
- `README.md`: section 3 says tripled, and „etwas mattere“ instead of „staubige“.
- Beyond the ticket: `src/director/camera.js`. The obstacle clearance of rocks more than 1 unit beside the camera lifted it in some worlds (seeds 7 and 10, also before this ticket), so the pair was seen from above. The lift from rocks and food now fades out within 1 to 3 units of the pair. Terrain clearance is unchanged.

**Why 3:** with 2, seed 130 stayed nearly equal (size 0.95 became 0.90). With 3 it is 0.85. The price: more genes hit the end of their range, so strong worlds look more alike.

**Screenshots** `tickets/img/NS-091-{before,after}-seed{130,58,7}.png`, build over `file://`, Chrome with Metal, 1728x996, pixel ratio 1.5, day 45. Taken with the sim stepped to day 45 and the camera set directly to the pair shot, not by riding through.

**What is visible**
- Size and body length: the descendant is smaller in seeds 130, 58, 7 (and 10, checked, not saved). Clearest in 58, weakest but noticeable in 130.
- Legs: longer relative to the body, so the stance looks more spindly. In absolute length both look about the same, because longer legs and the smaller body cancel out. A viewer may not name this.
- Antennae: longer relative to the head in the descendant, hardly different in absolute length. Weak.
- Head: smaller together with the body; no difference of its own to see.
- Eyes: no visible difference. The sight mean barely moves (e.g. 396 → 394 in seed 130).
- Old against new now rests mostly on the labels; the ancestor is only a little duller.
- Crowd ants stay behind or beside the pair and do not cover it; the pair is in focus.

**Checked**
- `npm test` 38/38, `npm run build` gives one `dist/index.html`.
- Camera from the nest overview through the pair to the split, seeds 130, 7, 10: peak camera speed equal to before (8.3 to 8.4 units/s).
- Frame rate on the pair shot, before → after, one run each: seed 130 63 → 61 fps (frames over 20 ms: 78 → 85), seed 7 74 → 69 (4 → 29), seed 10 75 → 68 (2 → 27).

**Open**
- A person who does not know the project names two body differences (human).
- The pair shot got slower (see above). If it shows on the presentation laptop, lower the hair detail of the two ants.

## Accepted (25.12.2026)

The author delegated the acceptance to Claude. A box that is still open was not checked in the way it is written, see Result. The question to a person who does not know the project moves to NS-062.

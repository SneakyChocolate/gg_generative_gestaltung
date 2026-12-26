# NS-123 Blur without a dot pattern

Milestone: M8 · Category: look · Priority: P2 · Size: S · Assignee: agent · Depends on: NS-122

## Goal

Blurred areas are smooth on every screen.

## Context

At pixel ratio 1 the depth of field shows a fine dot pattern, clearest on plants and needles behind the nest. It comes from turning the 40 samples per pixel by a fixed noise (`turn` in `post.js`). At ratio 1.5 it is much weaker, but the lecturer may use an ordinary monitor.

## Implementation

1. Small smoothing pass after the blur, only where the blur is strong, so that sharp parts stay untouched.
2. Alternative: less rotation and more samples. Compare cost and picture.
3. No averaging over several frames: it would smear legs.

## Files

Changed: `src/look/post.js`.

## Done when

- [ ] Shots 5 and 11 at pixel ratio 1 and 1.5: no pattern at 100 % zoom
- [ ] The sharp ant is unchanged (crop comparison)
- [ ] At most 0.5 ms more per frame

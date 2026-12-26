# NS-120 Job colour that belongs to the body ⚠

Milestone: M8 · Category: look · Priority: P1 · Size: S · Assignee: agent + human · Depends on: NS-119

## Goal

The job is still visible, but looks like part of the ant instead of a painted ring.

## Context

In close-ups the saturated blue or green band on the abdomen looks like plastic. The colours come from the 2024 version (royal blue, green, pale green) and connect the stations, so they must not disappear.

⚠ **Decision for the author**, from pictures: (a) shimmer in the job colour that depends on the viewing angle, as on beetles; (b) coloured hairs instead of a coloured shell; (c) today's band, less saturated and with a soft edge. Suggestion: (a).

## Implementation

1. Build the three variants behind a temporary switch, same ant, same light, shots 8 and 11.
2. Author chooses. Remove the other two and the switch.
3. Same look in the studio model and both baked levels, otherwise the colour jumps when the ant comes closer.
4. Keep the strong flat colours during the metamorphosis (`uJobStrength`).

## Files

Changed: `src/render/station3/antMaterial.js`, if needed `hero/ant-material-v2.js`.

## Done when

- [ ] Decision and reason noted in the ticket
- [ ] A person who does not know the project can tell the three jobs apart in the portrait
- [ ] No colour jump between the levels of detail (video)
- [ ] No extra pass and no measurable cost

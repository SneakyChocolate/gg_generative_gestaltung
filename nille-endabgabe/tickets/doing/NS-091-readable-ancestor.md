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

- [ ] Before and after screenshots for two seeds
- [ ] A person who does not know the project names two body differences (human)

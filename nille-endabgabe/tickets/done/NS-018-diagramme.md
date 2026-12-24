# NS-018 Chart panels for station 1

Milestone: M2 · Category: render-s1 · Priority: P0 · Size: M · Assignee: agent · Depends on: NS-015, NS-017

## Goal

Three line charts stand behind station 1 and grow live with the days of the s1 sim.

## Context

The charts already existed in 2022 (concept, station 1). Style: plain line charts. With each day a point is added, the x axis compresses so the full width is always used. Do not rebuild the old code, only style and behavior.

1. Population over time
2. Deaths per day vs. births per day
3. Average of the genes over time (which traits die out, which get inherited)

Placement as in `../demo.html` (`chartPanel`): three panels 12×7.5 in a row behind the surface, `y = 6`.

## Implementation

- `charts.js`: `createChart(title, series)` → canvas 512×320 → plane, `MeshBasicMaterial({ toneMapped: false })`.
- Redraw only when `stats.population.length` changes (once per day), not every frame.
- Chart 3: genes normalized to their range (`(m − lo)/(hi − lo)`), one line per gene, small legend.
- New point: the line grows over 0.5 s to the new point (linear interpolation of the last segment), so the growth is visible.
- Look: light paper `#f4f1e8`, dark axes, 2.5 px lines, system font. Colors: population green, births blue, deaths red, genes four clearly distinguishable tones.

## Formulas

- x compression: `x_i = left + i · width / (n − 1)`
- y: `y = bottom − v / (max · 1.1) · height`, `max` = maximum of the visible series

## Files

New: `src/render/charts.js`. Changed: `src/render/station1.js`.

## Done when

- [x] Three panels visible, lines grow per day
- [x] After restart of the s1 sim the charts start empty
- [x] Draw calls per frame do not increase due to the charts (textures only updated on a new day)

## Result

**Files:** new `src/render/charts.js`, changed `src/render/station1.js` (creates the three panels and calls `chart.update(sim.stats, time)` per frame).

**Implementation:** `createChart(title, series)` creates a canvas 512×320 on a plane 12×7.5 with `MeshBasicMaterial({ toneMapped: false })`. A series is `{ key, color, label?, range? }` and reads `stats[key]`. With `range` it is normalized to `(m − lo)/(hi − lo)`. The panels sit, as in the demo, at x = −13/0/13 relative to station 1, y = 6, z = −18. Paper `#f4f1e8`, dark axes, lines 2.5 px, system font. Population green, births blue, deaths red, genes in four Okabe-Ito tones (speed, sight, wobble, size). From two series on there is a small legend. x and y follow the formulas in the ticket, with `max = max(1, alle sichtbaren Werte des Panels)`. For the normalized genes this gives a fixed scale from 0 to 1. New segment: it grows linearly over 0.5 s to the new point. NaN means (population 0) break the line. Redrawn only when the length of the series changes, and then for 0.5 s for the growth.

**Checked:**

- Playwright, station 1 alone, s1 seed 1: after 3 days the line has grown up to the 3rd point. 0.27 s after a dusk the last segment is about half drawn. After extinction (4 days with population 0 and NaN genes) the gene lines end cleanly, and population and deaths continue at 0. No errors.
- Real page `?seed=1`: before extinction the charts are filled. After the restart (screenshots at 47–65 s) they are empty, and from the 2nd day lines appear again.
- Draw calls (`renderer.info.render.calls`), measured at start, day 3, during growth, day 5, day 6 and after extinction: always 4 (station plane plus 3 panels). The panels therefore cost 3 calls once, and no more come. Redrawing one panel costs about as much as the station texture (see NS-017) and only happens in the 0.5 s after a dusk.

**Screenshot:** [img/NS-018-diagramme.png](../img/NS-018-diagramme.png)

**Deviations:** Because of the growth animation, the texture is uploaded every frame for 0.5 s per day, not just once per day. With only one point nothing is drawn (formula with `n − 1`). After a restart the charts therefore stay empty for about 2 days (≈ 12 s).

**Open / observation on sim:** In s1 all gene means start at about 0.5 (evenly distributed) and hardly move until extinction. There are almost no births. The gene chart therefore shows little selection so far. This depends on the balancing (NS-016), not on the charts.

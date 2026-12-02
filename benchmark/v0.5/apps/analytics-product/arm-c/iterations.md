# TIDE — Arm C (AXIS V0.5.0) — build + inspection log

Design spine: daylight analyst desk — cool paper grey-green canvas, white sheets, deep pine structure, mint confined to data marks, Georgia numerals. Metric ribbon as a ruled ledger strip (not cards), funnel + annotations canvas, full-width retention heat grid, report ledger.

## Cycle 1 — first capture

Functional 7/7, console 0, contrast floor 5.56 with zero low nodes; but `maxOverflowPx` = 188 at the 390px retention route.

A per-route probe located the cause: the heat table's `min-width:560px` propagated through the panel's automatic minimum size, so the panel itself grew to 562px and pushed the page instead of letting the scroll container do its job. The reports ledger also cramped at 390px.

## Cycle 2 — corrections

- `.panel { min-width: 0 }` and `max-width:100%` on the heat wrapper so the scroll container constrains the table.
- Reports table wrapped in `.tbl-wrap` with horizontal overflow.
- Heat grid switched to `table-layout: fixed` with a 26% cohort column so bands distribute evenly instead of leaving half the grid empty on desktop.
- Reports ledger gets a `reports-ledger` class: below 719px the Owner and Last run columns collapse, leaving report + cadence + state readable.

## Final measured state

| metric | value |
| --- | --- |
| overflow 1440/768/390/320 | 0 / 0 / 0 / 0 |
| contrast floor | 5.56 (0 low nodes) |
| h1/body ratio | 2.62 |
| font families | 2 |
| svg per view | 0 |
| clipped nodes | 0 |
| small touch targets | 0 |
| functional | 7/7 |
| console / request errors | 0 / 0 |

## Honest weaknesses

- At 390/320 the heat grid still scrolls horizontally rather than reflowing; weeks 5–8 sit off-screen behind a hint line.
- The overview's retention panel duplicates the retention route at smaller scale — deliberate, but costly in length on mobile.
- No interaction on funnel steps; they are read-only.

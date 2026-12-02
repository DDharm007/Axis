# DEPOT — Arm C (AXIS V0.5.0) — build + inspection log

Design spine: Swiss market catalogue — bright paper, ink type, one cobalt accent, catalogue plate numbers and ticket-style prices. Feature spread + 3-column catalogue; Georgia listing names, monospaced prices; no rounded cards or shadows.

## Cycle 1 — first capture

Overflow 0, contrast floor 5.85 (0 low), functional 7/7, console 0. Defects: 9 small touch targets, 5 clipped nodes.

Screenshot inspection found the desktop catalogue strong, but at 390px:

1. Each "View →" link measured 42×44 — 9 of them, exactly the 9 listings.
2. The horizontally scrolling category chips shrank ("Instruments" clipped to 84px inside an 87px content box).
3. Card footers wrapped condition text under the price, pushing "View" onto a third line and making rows ragged.

## Cycle 2 — corrections

- `.view` got `min-width:44px` + centred content.
- `.chip` got `flex: 0 0 auto` so chips keep intrinsic width and the strip scrolls.
- Under 719px the card condition label is hidden and the footer stays on one row: price left, View right.

## Final measured state

| metric | value |
| --- | --- |
| overflow 1440/768/390/320 | 0 / 0 / 0 / 0 |
| contrast floor | 5.85 (0 low nodes) |
| h1/body ratio | 2.93 |
| font families | 2 |
| svg per view | 0 |
| clipped nodes | 0 |
| small touch targets | 0 |
| functional | 7/7 |
| console / request errors | 0 / 0 |

## Honest weaknesses

- The sellers ledger hides the rating column below 719px rather than reflowing; buyers lose the ranking signal.
- The sell route's desktop column leaves a large empty region under the steps.
- Listing "View" links point back to the browse route — there is no object detail page.

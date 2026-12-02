# HARBOR / control — Arm C (AXIS V0.5.0) — build + inspection log

Design spine: harbour dispatch paper — warm off-white stock, ink rules, amber hazard marks, pine for healthy state. Ticket ledger with SLA meters, shift board, breach rail. No cards-grid dashboard, no gradients.

## Cycle 1 — first capture

Overflow 0 / narrow 0, contrast floor 5.78 (0 low nodes), functional 7/7, console 0. Remaining defect: 3 small touch targets.

Visual inspection found the composition held up: ledger-first desktop with the rail carrying crew load, breach warnings and a CSS gate chart; mobile swaps the ledger for ticket stubs with priority flags and full-width SLA meters, filters stay 44px chips.

## Cycle 2 — corrections

- Probed the DOM for the failing targets: the P1/P2/P3 filter chips measured 43.2×44 because of intrinsic width at 12px Consolas. Added `min-width:44px`; all targets now ≥44px.
- Everything else verified from the re-captured screenshots; no further edits needed.

## Final measured state

| metric | value |
| --- | --- |
| overflow 1440/768/390/320 | 0 / 0 / 0 / 0 |
| contrast floor | 5.78 (0 low nodes) |
| h1/body ratio | 2.62 |
| font families | 2 |
| svg per view | 0 (CSS meters and bars) |
| clipped nodes | 0 |
| small touch targets | 0 |
| functional | 7/7 |
| console / request errors | 0 / 0 |

## Honest weaknesses

- The incidents route leaves a large empty area below the escalation panel on desktop.
- Coverage matrix cells are not tappable; there is no editing path for shift coverage.
- The search field filters the current route only; there is no global result grouping.

# BROADSIDE — Arm C (AXIS V0.5.0) — build + inspection log

Design spine: newsprint broadsheet — cream stock, black rules, stamp red, oversized Georgia headlines, drop caps, dateline and tide table. Three routes: front of reportage, a long-read essay with contents rail, letters with editor replies.

## Cycle 1 — first capture

Overflow 0, contrast floor 6.76 (0 low), functional 7/7, console 0, clipped 0, font count 1 (Georgia across body, headline and lede).

Visual inspection found two editorial polish defects:

1. The "Write a letter" action aligned to the bottom of the headline block (`align-items:flex-end`), so it hung beside the body text instead of sitting with the kicker.
2. Letter dates wrapped to two lines on mobile ("03 / Dec") because the subject and date shared a squeezed baseline row.
3. The lead body ran a touch wide for comfortable measure on the desktop column.

## Cycle 2 — corrections

- Head row switched to `align-items: flex-start` so the action aligns with the kicker/headline block.
- Letter meta got `white-space: nowrap`; the subject wraps instead of the date.
- Lead body capped at 68ch within its track.

## Final measured state

| metric | value |
| --- | --- |
| overflow 1440/768/390/320 | 0 / 0 / 0 / 0 |
| contrast floor | 6.76 (0 low nodes) |
| h1/body ratio | 2.8 |
| font families | 1 |
| svg per view | 0 |
| clipped nodes | 0 |
| small touch targets | 0 |
| functional | 7/7 |
| console / request errors | 0 / 0 |

## Honest weaknesses

- The lead story stays on the front page even when a search excludes it; only the river filters.
- Essay contents jump nowhere — the TOC is a label list, not in-page anchors.
- Letters have no pagination; a long ledger will simply lengthen the page.

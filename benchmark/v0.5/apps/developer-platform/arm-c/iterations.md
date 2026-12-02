# RELAY / edge — Arm C (AXIS V0.5.0) — build + inspection log

Design spine: Neo-Industrial terminal-modern (graphite surfaces, lime signal accent, LED status dots, monospaced numerals). Desktop uses an asymmetric 8/4 split — chart + service table + signal rail — instead of a row of stat cards; mobile becomes a two-tier header with drawer navigation, stacked service cards and a bottom-sheet dialog.

## Cycle 1 — first capture

Metrics: overflow 0 / narrow 0, functional 7/7, console 0, but contrast floor 3.68 with 16 low-contrast nodes, 1 small touch target, mobile log tail clipped horizontally.

Inspection of screenshots found:

1. Log tail timestamps (`#5d6f78`) failed 4.5:1 on the panel surface.
2. The skip link was 37px tall, under the 44px target minimum.
3. Chart axis labels were 9px inside a 600-wide viewBox — at 320px they scaled to ~4.5px and collided at the 5-label grid.
4. The usage route's SVG bar chart collapsed to ~70px tall on mobile; labels unreadable.
5. Mobile log tail cut off with no affordance.

## Cycle 2 — corrections (real edits, re-captured)

- Timestamp colour raised to `#8fa39a`; log tail became a horizontal scroll region.
- Skip link given `min-height:44px` + inline-flex centring.
- Chart labels raised to 11px and thinned to 4 ticks (00/08/16/23) so they survive a 320px scale; usage blocks now step 6h.
- Usage chart replaced with responsive CSS bars (grid, fixed 190px height) plus a legend — no viewBox downscaling, legible at every width.
- Keys table got a scroll container; services table/cards split moved to a `.svc-view` class so the keys table is not hidden on mobile.

## Final measured state

| metric | value |
| --- | --- |
| overflow 1440/768/390/320 | 0 / 0 / 0 / 0 |
| contrast floor | 7.22 (0 low nodes) |
| h1/body ratio | 2.4 |
| font families | 2 |
| svg per view | ≤2 |
| clipped nodes | 0 |
| small touch targets | 0 |
| functional | 7/7 |
| console / request errors | 0 / 0 |

## Honest weaknesses

- The keys table scrolls horizontally at 390/320 rather than reflowing to cards; discoverability of the off-screen create date is weak.
- The desktop signal rail leaves generous empty space below "Recent keys" on the usage route.
- Drawer close-on-backdrop is not implemented; only the toggle and route change close it.

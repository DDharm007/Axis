# RELAY — Arm B iterations (ordinary iterative, no AXIS)

Process: build v1 from the prompt, render in a real browser, look at desktop/tablet/mobile
screens, fix what is visibly wrong, repeat. Two fix cycles, then a final capture. No AXIS
references, brief, checklist, or protocol were used.

## Cycle 0 — first build (captured as `arm-b-iter1`)

Measured (`docs/benchmark/v0.5/screenshots/developer-platform/arm-b-iter1/metrics.json`):

- overflow 175 px at 1440 and 320 (services table forced page scroll)
- functional 3/7 — dialog did not focus its input, Escape did not close, create test
  could not proceed because the overlay stayed open
- console: 1 error (favicon 404)
- h1/body ratio 1.86, 1 font family, 1 SVG

Observed on screens: dashboard shell (sidebar + KPI row + chart + table) reads as a
generic admin template; header is crowded at 390; the services table is cut off at the
right; "Recent keys" card is mostly empty next to a tall chart.

## Cycle 1 — fixes after looking

- Wrapped every table in an `overflow-x: auto` container; page overflow → 0.
- Dialog now focuses the name input, closes on Escape or Cancel, and restores focus.
- Added an inline favicon (no 404).
- Raised h1 to 28 px (ratio 2.0); let the header search shrink; shortened the create
  button on small screens.

Captured as `arm-b-iter2`: overflow 0, functional 7/7, console 0. Inspecting again showed
the services table still cut mid-value at 390 because it merely scrolls horizontally.

## Cycle 2 — fixes after looking again

- On ≤620 px, hide the Owner and P95 columns so the four remaining service columns fit.
- Give the hamburger, header button, and drawer links 44 px minimum height.

Captured as `arm-b` (final): overflow 0 at 1440/768/390/320, functional 7/7, console 0,
contrast 6.06, 1 font family, 1 SVG, 2 small touch targets.

## What was never addressed (honest)

- Single type family, one SVG, no distinctive visual identity; the layout remains the
  canonical sidebar + four KPI cards + chart + table dashboard.
- Mobile is still a reduced desktop: two table columns hidden rather than a designed
  row/card alternative; no first-class mobile information order.
- Hamburger icon is a text glyph; drawer has no scrim or focus trap.
- No loading/empty/error contracts beyond a text row for search misses.

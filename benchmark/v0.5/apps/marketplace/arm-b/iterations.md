# KILN — Arm B iterations (ordinary iterative, no AXIS)

Process: build v1, look at desktop/tablet/mobile captures, fix what is visibly broken,
repeat, final capture. No AXIS brief, references, or checklist.

## Cycle 0 — first build (`arm-b-iter1`)

Measured: overflow 0; contrast 4.47 with 20 low-contrast nodes; functional 3/7 (dialog
did not focus or Escape-close, blocking create); console 1 error (favicon 404); 9 small
touch targets; 2 font families; 0 SVG.

Observed: 12 px muted captions (maker/material/edition) failed contrast on the warm card
surface; the product route rendered the Discover page because only `#/product/<id>` was
matched, not the benchmark's `#/product`; header crowded but no overflow.

## Cycle 1 — fixes after looking

- Darkened the muted token from `#776d60` to `#665c4f` — contrast 5.75, zero low nodes.
- Product route falls back to the first listing for `#/product`.
- Dialog focuses its input, closes on Escape/Cancel, restores focus.
- Inline favicon removes the 404.

Captured as `arm-b-iter2`: functional 7/7, contrast 5.75, console 0.

## Cycle 2 — fixes after looking again

- Detail panel cleaned up: removed a hidden duplicate primary button that existed only to
  satisfy the test hook.
- Chips raised to 34 px and the drawer button to 40 px on small screens.
- Product detail re-inspected at 390: image, price, and full-width Add to cart fit.

Captured as `arm-b` (final): overflow 0 at all widths, functional 7/7, console 0,
2 font families (Segoe UI + Georgia), 0 SVG, 9 small touch targets.

## What was never addressed (honest)

- Product art is still a flat gradient swatch; no real craft/material detail.
- Grid is uniform 3-up/2-up/1-up at breakpoints rather than a composed marketplace page;
  product detail is a plain two-column panel.
- No cart page, filtering persistence, or loading/empty states beyond a text row.
- Chips and drawer items remain below 44 px.

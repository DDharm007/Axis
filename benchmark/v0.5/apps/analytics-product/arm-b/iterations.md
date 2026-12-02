# PRISM — Arm B iterations (ordinary iterative, no AXIS)

Process: build v1, view desktop/tablet/mobile, fix visible defects, repeat, final
capture. No AXIS brief, references, or checklist.

## Cycle 0 — first build (`arm-b-iter1`)

Measured: overflow 0; contrast 1.0 with 15 low nodes (rgba heat cells); functional 3/7
(dialog focus/Escape missing, create blocked); console 1 error (favicon 404); 4 small
touch targets; 1 font family; 1 SVG; h1/body 1.93.

Observed: light dashboard with four KPI cards, smooth area chart, funnel bars, segment
table, and a retention heatmap. Heat cells used `rgba()` teal with flipping white text;
mid-range cells were hard to read. Chart y-axis had no labels.

## Cycle 1 — fixes after looking

- Replaced rgba heat fills with six solid bands and per-band text colors (first attempt
  still failed at 4.43:1 for the 46–62% band).
- Dialog focuses its input, closes on Escape/Cancel, restores focus.
- Inline favicon removes the 404; h1 raised to 28 px.

Captured as `arm-b-iter2`: functional 7/7, console 0, but contrast 4.43 with 33 low
nodes — measured precisely rather than eyeballed.

## Cycle 2 — fixes after measuring

- 46–62% band switched to a darker teal with white text; dash cells darkened.
- Re-captured: contrast 4.69, zero low nodes.

Captured as `arm-b` (final): overflow 0, functional 7/7, console 0, contrast 4.69,
1 font family, 1 SVG, 4 small touch targets.

## What was never addressed (honest)

- Generic light analytics dashboard: four KPI cards, one area chart, one funnel, one
  table; no product-specific composition.
- Mobile segments table wraps definitions into three lines; no card alternative or
  column priority. No year-over-year or small multiples.
- No loading/error/empty states beyond a text row; chart lacks axis labels or tooltips.

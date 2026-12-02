# THE LONG WAY — Arm B iterations (ordinary iterative, no AXIS)

Process: build v1, view desktop/tablet/mobile, fix visible defects, repeat, final
capture. No AXIS brief, references, or checklist.

## Cycle 0 — first build (`arm-b-iter1`)

Measured: overflow 0; contrast 5.37; functional 3/7 (dialog focus/Escape missing, create
blocked); console 1 error (favicon 404); 4 small touch targets; 1 sampled font family
(Georgia); 6 SVG sketches on home.

Observed: masthead reads well, but the small story art appeared as a half-width band
pushed right inside each card, and the article route under `#/article` was untested.

## Cycle 1 — fixes after looking

- Dialog focuses its input, closes on Escape/Cancel, restores focus.
- Inline favicon removes the 404.
- Explicit `width:100%` on story art containers and SVGs.
- Captured as `arm-b-iter2`: functional 7/7, console 0. The art still rendered as a
  156 px band inside a full-width card: the SVG viewBox letterboxed itself.

## Cycle 2 — fixes after looking again

- Gave the card art surface a matching beige background and switched the sketch to
  `preserveAspectRatio="xMidYMid slice"`, so the drawing fills the card width.
- Re-inspected home, article, and archive at 390/768/1440: art bands now full width;
  archive rows collapse to one column on mobile.

Captured as `arm-b` (final): overflow 0, functional 7/7, console 0, contrast 5.37,
1 sampled font family, 6 SVG sketches on home, 4 small touch targets.

## What was never addressed (honest)

- The sketches are decorative line drawings reused across every story; there is no
  per-essay visual identity.
- Story cards keep a uniform 3-up/1-up rhythm; no editorial pacing beyond the single
  lead story. Mobile is a straight stack with no cross-links or reading progress.
- Search and year filter are simple substring/match filters; no empty-state guidance,
  no loading states, and the pitch flow ends at a toast.

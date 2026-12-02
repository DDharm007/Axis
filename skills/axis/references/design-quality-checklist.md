# Design Quality Checklist — Run During Real Work

> Concise enough to use while coding, complete enough to gate completion. Run it before
> saying a frontend task is done. Pair with the 12-dimension audit in
> [visual-quality-checklist.md](visual-quality-checklist.md) and the browser protocol in
> [visual-verification.md](visual-verification.md).

## DESIGN

- [ ] The interface has a clear, recognizable visual identity.
- [ ] It follows the requested or product-appropriate design language — one spine, consistently.
- [ ] The design suits the product category and its primary workflow.
- [ ] It avoids generic patterns (four-stat grid, purple gradient, rounded-card soup, decorative charts) unless genuinely justified.
- [ ] Design language is not forced onto a product that needs a different one.

## TYPOGRAPHY

- [ ] The hierarchy is obvious; the eye lands on the intended first thing.
- [ ] Font pairing is deliberate (≤ 2 families + 1 mono, each with a job).
- [ ] Text is readable at 16 px+ body, comfortable measure and leading.
- [ ] H1/body ratio ≥ 1.45× on desktop and mobile.
- [ ] Numbers use tabular figures and align; labels and units are consistent.

## LAYOUT

- [ ] Information is arranged logically (job → primary signal → action → details).
- [ ] The composition is balanced, with intentional alignment and rhythm.
- [ ] Content density fits the audience (dense for ops, calm for editorial).
- [ ] Primary actions are easy to find; one dominant action per surface.
- [ ] Unlike routes do not share an identical template.

## COMPONENTS

- [ ] Components share one language (radii, borders, spacing, type roles, icon set).
- [ ] Relevant states exist: hover, focus, active, selected, disabled, loading, error, empty.
- [ ] No decorative or non-functional controls; everything advertised works.
- [ ] Mobile variants exist (table→cards/scroll, modal→sheet, rail→drawer) rather than squeezed desktop parts.

## RESPONSIVENESS

- [ ] Desktop 1440 works: full nav, multi-column, detailed data.
- [ ] Tablet 768 works: rebalanced grid, simplified nav, touch sizing.
- [ ] Mobile 390 and 320 work: mobile-first order, drawer/bottom nav, designed tables/charts.
- [ ] No unintended horizontal overflow at any width.
- [ ] Touch targets ≥ 44 px; dialogs/sheets reachable; no truncated controls or text.

## FUNCTIONALITY

- [ ] Core interactions work: create/edit/delete/search/filter/navigate/state change.
- [ ] Forms validate with helpful messages; valid submit succeeds.
- [ ] Navigation and dialogs open/close correctly, including Escape and backdrop.
- [ ] Loading, empty, error, and success states exist.
- [ ] Relevant data persists where expected.

## ACCESSIBILITY

- [ ] Keyboard: skip link, logical order, visible focus, no traps, Escape closes overlays.
- [ ] Contrast: body ≥ 4.5:1, large/UI ≥ 3:1; color is never the only meaning.
- [ ] Labels: every input and icon-only control has an accessible name.
- [ ] Focus management: dialog/drawer focus in, return focus out; errors focused/announced.
- [ ] Reduced motion honored; text resizes to 200%; reflows at 320 px.

## FINAL QUALITY

- [ ] No unfinished sections, placeholder rows, lorem ipsum, or dead links.
- [ ] No obvious visual defects (clipping, collisions, misalignment, orphaned labels).
- [ ] The actual browser output at 1440/768/390 (+320) was inspected — not just captured.
- [ ] Console has no errors; network has no failed requests.
- [ ] Desktop and mobile both look intentionally designed, not scaled.
- [ ] Remaining limitations are stated honestly.

## Gate

Do not mark the work complete while any **critical** (broken/unusable) or **major**
(visibly wrong/inaccessible) item is open. Fix, re-render, re-inspect. Minor polish may be
reported as a known limitation rather than hidden.

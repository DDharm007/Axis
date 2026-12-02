# V0.5.0 Root-Cause Report — Why V0.4.0 UI Output Still Falls Short

Audit date: 2026-12-02. Scope: the AXIS UI Design Intelligence skill (SKILL.md + 31
references) and the V3 three-arm benchmark (source, captured screenshots, measured JSON).
This report is written **before** any V0.5.0 change, from the actual V0.4.0 artefacts.

## Evidence base

- Skill sources: `skills/axis/SKILL.md`, `skills/axis/references/*.md`.
- Benchmark sources: `benchmark/v3/arm-{a-normal,b-looping,c-axis}/`.
- Measured telemetry: `docs/benchmark/v3/arm-*/metrics.json`.
- Captured screenshots: `docs/benchmark/v3/arm-*/{route}-{desktop,tablet,mobile}.png`
  (48 images), including iteration folders for Arms B and C.
- Harness: `benchmark/v3/capture.mjs` (Playwright-core + system Edge).

## Measured baseline (V3, four routes × three viewports)

| Metric | A one-pass | B looping | C looping + AXIS V0.4.0 |
| --- | --- | --- | --- |
| Max overflow | 0 px | 0 px | 0 px |
| Low-contrast nodes | 12 (2.62:1) | 0 (5.02:1) | 0 (5.18:1) |
| Font families | 1 | 1 | 3 |
| Max SVG per view | 1 | 3 | 8 |
| H1 ÷ body | 1.71× | 1.86× | 3.40× |
| Console / request errors | 0 / 0 | 0 / 0 | 0 / 0 |
| Functional checks | 5/5 | 5/5 | 5/5 |

The measured gap is real on desktop, but a screenshot review exposes what the numbers
cannot: **the mobile experience is still a compressed desktop**, and the benchmark never
tests whether the skill generalizes to other product categories.

## Root causes

### RC-1 — Responsive guidance is principle-level, not design-level

`responsive-design.md` is 72 lines of principles ("adapt hierarchy", "collapse columns").
It has no per-viewport **composition contract**, no mobile navigation model, no
mobile-first information-priority procedure, no narrow-width requirement, and no
component-by-component mobile contract. Consequences visible in the captured evidence:

- `arm-c-axis/command-mobile.png`: the desktop header survives unchanged — four nav
  items squeezed into one row, the search field clipped to "Search worl", no drawer or
  bottom navigation. The KPI area is a 2×2 desktop-style card grid.
- `arm-a-normal/command-mobile.png`: cards are simply stacked; the information priority
  is identical to desktop.
- Tablet is treated as "desktop with fewer columns"; density and touch sizing are not
  re-decided.

Only `1440/768/390` were ever tested; 320 px was never checked, and dialogs/tables were
not re-composed, only resized.

### RC-2 — Typography guidance stops at the font menu

`typography.md` defines roles and a scale but not:

- how display type should differ by product category (editorial vs. analytics vs. tool);
- data typography (tabular numerals, aligned units, dense cell type, chart labels);
- a mobile type scale and hierarchy re-decision;
- how to audit for "random sizing" in a real cascade.

The benchmark confirms it: even the AXIS arm's advantage is mostly *adding* a mono role
(3.40× ratio); Arms A/B stay at one family and a single ratio band.

### RC-3 — Component guidance lacks per-component state contracts and mobile variants

`component-design.md` lists a generic state table but not which states each component
type must ship (table, kanban card, drawer, sheet, search, empty state), and not the
mobile replacement for each desktop component. There is no loading contract (skeletons,
pending buttons, disabled double-submit) and no consistency audit procedure. This is why
benchmark arms can pass functional checks while still shipping inconsistent tables,
dialogs that are only centered modals, and hover-first affordances on touch.

### RC-4 — Page composition is not category-complete, so the skill can overfit

`page-composition-recipes.md` gives good route archetypes, but the benchmark only tested
one category (an operations dashboard). Nothing verifies that the skill produces a
marketplace, an editorial site, a creative tool, a developer platform, or an analytics
product with a *different* composition rather than the same sidebar-plus-cards skeleton.
The skill also lacks an explicit rule that the design language must follow the product
and the user's request, not default to the benchmark's neo-industrial look.

### RC-5 — Interaction and accessibility are scattered across three files

`micro-interactions.md`, `accessibility.md`, and parts of `component-design.md` overlap
and no single acceptance procedure ties them together. Missing from the skill:

- a keyboard route test (navigate every route and dialog without a pointer);
- dialog focus-trap/return-focus acceptance;
- form validation and error-announcement acceptance;
- an empty-state/loading/error acceptance per data view;
- reduced-motion and touch-target acceptance at mobile width.

### RC-6 — "Visual verification" is runtime-shaped, not host-portable

`visual-quality-checklist.md` is strong, but it assumes `axis verify-visual`. For hosts
without the Rust runtime there is no portable protocol: run the app, open a real browser,
walk the routes and viewports, capture, **look at** the images, fix, re-inspect. The skill
also does not force the distinction between "screenshot captured" and "screenshot
inspected", or record where the evidence lives.

### RC-7 — The benchmark cannot prove generalization

One application, one category, one design language. There is no multi-prompt suite, no
per-category acceptance, and no frozen cross-arm comparison per application. The harness
is hard-coded to four routes and one CRUD flow, so it cannot be re-used across categories
without changes.

### RC-8 — No final checklist or completion policy

The 12-dimension audit exists, but there is no short, practical checklist a coding agent
can run *during* real work, and no statement that the UI mode is mature and only
maintenance releases follow. Without that, the mode invites endless stylistic churn
instead of evidence-driven refinement.

## What must be preserved

- The V0.3/V0.4 design-language library (8 languages, 30 references) and its contracts.
- The mandatory brief, quality budgets, anti-generic rules, and 12-dimension critique.
- The Rust runtime, `axis verify-visual`, requirement traceability, and all existing
  tests. No new agent, app, builder, or separate UI mode.
- Progressive disclosure: SKILL.md stays short; references load on demand.

## V0.5.0 change plan (mapped to the six objectives)

| Objective | Change |
| --- | --- |
| 1. Distinctive identity | Sharpen `anti-generic-ui.md` and `design-language-selection.md`; add a category→language routing matrix; keep one-language consistency rule. |
| 2. Mobile & tablet | Rewrite `responsive-design.md` into a per-viewport composition contract (nav, search, tables, charts, dialogs, touch, 320 px); add mobile acceptance. |
| 3. Typography & hierarchy | Expand `typography.md` with category display strategies, data/UI type, mobile scale, and an audit procedure. |
| 4. Components & composition | Expand `component-design.md` state matrix per component; add category compositions; strengthen `page-composition-recipes.md`. |
| 5. Interaction & a11y | Add `interaction-and-accessibility.md` as a single acceptance procedure; link motion and focus management. |
| 6. Verification & benchmark | Add `visual-verification.md` (portable browser protocol + evidence format); add `design-quality-checklist.md`; build a six-category, three-arm benchmark with a generalized harness. |

## Honest limitations

- The audit is of one benchmark family produced by one agent; it identifies process
  gaps, not model-level limits.
- Automated metrics are proxies; screenshots were inspected by the same agent that will
  build V0.5.0, so category judgements remain qualitative.
- The new benchmark still uses one model and one host to isolate method, not model.

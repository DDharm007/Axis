# AXIS v0.5.0 Release Notes — Final UI Design Skill Refinement

**Release date:** 2026-12-02
**Focus:** Completing the UI Design Intelligence mode — per-category composition, designed mobile/tablet layouts, a final quality checklist, and a benchmark that separates inspected builds from unmeasured ones.

## What this release changes

This is the final refinement of the existing UI skill, not a new product surface. UI mode is
complete after this release; later work is maintenance and evidence.

- **Final Design Quality Checklist** — eight gates (DESIGN, TYPOGRAPHY, LAYOUT, COMPONENTS,
  RESPONSIVENESS, FUNCTIONALITY, ACCESSIBILITY, FINAL QUALITY) that must pass before any UI
  task is called done.
- **Page composition recipes** — a composition contract per category, so dashboards stop
  collapsing into sidebar + four stat cards and editorial/marketplace/creative pages get their
  own structure.
- **Design brief before code** — product understanding, spine, foundations, composition
  contract, component inventory, interaction/a11y plan, verification plan.
- **Mobile as a design decision** — drawer/bottom-sheet navigation, ticket-stub rows instead of
  tables, 2-column catalogues, and a 320 px narrow check, instead of shrinking desktop.
- **Interaction and accessibility acceptance** — focus trap and restore, Escape, validation,
  loading/empty/error, reduced motion, 44×44 targets, contrast floors.
- **Verify-then-correct loop** — multi-route capture, genuine inspection of every screenshot,
  corrective edits, re-capture.

Root causes for each change are documented in
[`V0_5_ROOT_CAUSE_REPORT.md`](V0_5_ROOT_CAUSE_REPORT.md).

## Six applications × three arms (real captures)

Equalised conditions: plain HTML/CSS/JS, shared test contract, four viewports
(1440×1000, 768×1024, 390×844, 320×640), and the same harness
([`benchmark/v0.5/capture.mjs`](../benchmark/v0.5/capture.mjs)).

| Arm | Method |
| --- | --- |
| A | One pass, no design references |
| B | Render → measure → fix, up to three cycles, without AXIS |
| C | Cycles + AXIS V0.5.0: design brief, mobile-first composition, real inspection |

| App (category) | Contrast A/B/C | Small targets A/B/C | H1/body A/B/C |
| --- | --- | --- | --- |
| Developer platform | 6.78 / 6.06 / **7.22** | 10 / 2 / **0** | 2.00 / 2.00 / **2.40** |
| Operations dashboard | 5.09 / 4.91 / **5.78** | 21 / 14 / **0** | 2.14 / 2.14 / **2.62** |
| Marketplace | 5.04 / 5.75 / **5.85** | 16 / 9 / **0** | 2.93 / 2.71 / **2.93** |
| Creative app | 6.17 / 6.10 / **7.07** | 83 / 81 / **0** | 2.14 / 2.00 / **2.90** |
| Editorial site | 6.57 / 5.37 / **6.76** | 16 / 4 / **0** | 3.11 / 2.93 / 2.80 |
| Analytics product | 4.74 / 4.69 / **5.56** | 5 / 4 / **0** | 2.14 / 2.00 / **2.62** |

Overflow is 0 px for all arms in all apps and all viewports, and functional checks are 7/7
everywhere — those metrics no longer separate methods and are reported as saturated, not as
wins. Arm C's repeatable advantages are zero undersized targets (all six), the best contrast
floor (five of six), and a larger type-scale ratio (four of six).

Full method, per-app tables, definitions, supported/unsupported claims and limitations:
[`docs/benchmark/v0.5/README.md`](benchmark/v0.5/README.md).

## Interpretation, honestly

- Single-agent process comparison; arms differ in method, not model.
- Aesthetics are judged from screenshots, not by users.
- Contrast sampling skips unknowable backgrounds and uses a 3.0 floor for large text.
- Each Arm A/B build received only mechanical bug fixes during its loop; Arm A remains a
  one-pass baseline.
- The benchmark is not a claim that AXIS wins every category; editorial type scale and
  marketplace contrast are examples where B/A are competitive.

## Upgrade notes

- Workspace version: `0.5.0` (`Cargo.toml`, `Cargo.lock`). No runtime API changes.
- Skill consumers: reload `skills/axis` (or the host adapter) to pick up the refined
  references and the final checklist.
- Reproduce: serve each arm locally and run `capture.mjs` (commands in
  [`docs/benchmark/v0.5/README.md`](benchmark/v0.5/README.md)).

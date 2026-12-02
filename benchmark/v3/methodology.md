# V3 Three-Arm Methodology — Prompt-Only vs. Looping vs. Looping + AXIS

## Goal

Test whether AXIS V0.3.0 UI Design Intelligence produces measurably better frontend results than (A) ordinary one-pass prompting and (B) a generic iterative refinement loop.

## Arms

| Arm | Directory | Method |
| --- | --- | --- |
| **A — Normal prompting** | `arm-a-normal/` | One-pass build directly from the shared prompt. No design references, no critique loop. |
| **B — Looping** | `arm-b-looping/` | Build, then iterate with a generic render → self-critique → fix loop (≥ 2 cycles) using general best practices — **without** AXIS references. |
| **C — Looping + AXIS** | `arm-c-axis/` | Apply AXIS V0.3.0 (`design-brief-template`, `design-language-selection`, `quality-budgets`, `page-composition-recipes`, `anti-generic-ui`, `visual-quality-checklist`) and run the same render → critique → fix loop, enforcing measurable budgets. |

## Controls

- **Same prompt**: all arms receive the exact `shared-prompt.md`.
- **Same stack**: plain HTML/CSS/JS, no build step, no framework.
- **Same data requirements**: realistic interconnected seed data + localStorage persistence.
- **Same viewports**: Desktop `1440×1000`, Tablet `768×1024`, Mobile `390×844`.
- **Same evaluation**: one Playwright-based harness (`capture.mjs`) measuring identical metrics for every arm.
- **Accessibility of fixes**: each arm may repair outright breakage it introduced (crashes,
  overflow, missing favicon) so functional scores measure feature completeness rather
  than incidental bugs. Design iteration is only performed by Arms B and C per their
  method definition; Arm A received no design iteration.

## Honest methodology limitations

- **Single-agent simulation.** All three arms are produced by the same AI agent to control for model variance; the arms differ in *method*, not in underlying model. This is a comparison of *process*, not of different models.
- **Not production software.** These are benchmark applications, not shippable products. The plain-HTML/CSS/JS stack is chosen for fairness and reproducibility, not realism of a real team's stack.
- **Metrics are proxies.** Automated metrics (overflow, contrast, heading/body ratio, console errors, chart counts, functional checks) approximate visual quality; they do not replace human design judgment.
- **Contrast sampling limits.** The harness samples up to 400 visible text nodes per route
  and skips nodes over gradients/images where the effective background is unknowable, so
  counts are a floor, not a full audit.
- **Status-change check.** The functional check edits a task, re-opens it, and reads the
  status control; it is intentionally view-agnostic (works in table and kanban arms).
- **No fabricated results.** All screenshots are captured from the real rendered apps; all numbers are produced by `capture.mjs`. No screenshots or scores are invented.

## Scoring dimensions

1. Horizontal overflow at 3 viewports
2. Console / network errors
3. Lowest sampled text contrast
4. Heading/body type-scale ratio
5. Distinct font families
6. Chart (SVG) variety and count
7. Functional checks (create/edit/delete/search/filter/status)
8. Anti-generic composition (visual inspection of screenshots)
9. Completion (empty/loading/error states, real data)

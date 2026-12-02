# Arm B — Generic Looping Log

Same prompt, same stack, same harness as every arm (`../shared-prompt.md`, `../capture.mjs`).
Arm B simulates a developer who iterates with **generic self-critique only** (no AXIS
references, budgets, or design languages). Each cycle below was a real build → capture →
inspect → fix loop; numbers are copied from the harness output folders.

## Cycle 1 — initial build (`arm-b-looping-iter1`)

Harness results (4 routes × 3 viewports):

| Metric | Value |
| --- | --- |
| Max horizontal overflow | 0 px |
| Low-contrast text nodes | 12 (lowest 3.77:1) |
| Font families | 1 (`Segoe UI`) |
| Max SVG charts per view | 3 |
| Console errors | 0 |
| Functional checks | 5/5 |

Screenshot critique (iteration 1):
- Donut chart had **no legend** — color meaning was unreadable.
- Status bar chart x-axis read "To / In / In / Done" — two categories were truncated to
  the same label.
- KPI hints were all green, including "2 urgent", which is semantically wrong.
- Donut SVG stretched to the panel width, forcing a ~400 px row and leaving large dead
  space under the throughput chart.

## Cycle 2 — `arm-b-looping-iter2`

Fixes applied: legend with per-teammate counts, explicit bar labels
(To do / Doing / Review / Done), warning-toned KPI hints (`#b45309`), darker hint green
(`#047857`), fixed donut width (150 px) beside the legend.

| Metric | Value |
| --- | --- |
| Max horizontal overflow | 0 px |
| Low-contrast text nodes | **0** (lowest 5.02:1) |
| Font families | 1 (`Segoe UI`) |
| Console errors | 0 |
| Functional checks | 5/5 |

Screenshot critique (iteration 2):
- Throughput chart still had empty space below the plotted line and no axis grounding.
- Global search placeholder clipped on 390 px ("Search tasks, proje").

## Cycle 3 — final (`arm-b-looping`)

Fixes: horizontal gridlines + week labels in the area chart; shorter global-search
placeholder; card/ticket hover states retained.

| Metric | Value |
| --- | --- |
| Max horizontal overflow | 0 px |
| Low-contrast text nodes | 0 (lowest 5.02:1) |
| Font families | 1 (`Segoe UI` system stack) |
| Max SVG charts per view | 3 (area, donut, bars) |
| Console errors | 0 |
| Functional checks | 5/5 |

## What looping alone did not produce

- Still **one type family** (system UI stack, no display or mono face).
- One blue-tint accent system; no distinctive product identity.
- Charts are stock idioms without one bespoke/derived visualization.
- Composition stays a generic SaaS dashboard grid; no ranked information hierarchy
  beyond KPI cards, and no per-route composition recipe.
- Iteration was driven by obvious visual bugs, not by measured budgets (type scale,
  single primary CTA, density, chart-idiom diversity).

These gaps are what Arm C (looping + AXIS V0.3.0) must close to beat this arm.

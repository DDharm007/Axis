# AXIS V2.1 — Root-Cause Investigation Report: Why V2.0 Arm A Outperformed Arm B Visually

**Date:** December 2, 2026  
**Scope:** Investigation of `AXIS v0.2.0` against the V2.0 real-world ORBIT benchmark (`benchmark/v2/arm-a-prompt-only` vs `benchmark/v2/arm-b-axis`) and underlying AXIS architecture (`crates/axis-graph`, `crates/axis-verify`, `scripts/browser_probe.mjs`, `skills/axis/SKILL.md`).

---

## 1. Executive Verdict

In the V2.0 ORBIT benchmark, **Arm A (Prompt-Only)** delivered a noticeably more cohesive, visually hierarchical, and scannable frontend than **Arm B (AXIS v0.2.0)** despite AXIS generating a richer requirements graph (`NODE-TASK-*`) and passing all functional browser assertions.

The failure was **systemic across AXIS's planning, execution-context, and visual-verification layers**, not a CSS deficit:
1. AXIS generated **generic design metadata** (`architecture.rs`) instead of an opinionated product-specific design system, component hierarchy, and per-page quality contract.
2. AXIS compiled **flat per-requirement tasks** (`compiler.rs`) rather than dependency-ordered frontend engineering layers (tokens -> primitives/charts -> data layer -> individual page quality contracts -> visual critique -> refinement).
3. AXIS's browser gate (`browser.rs` + `scripts/browser_probe.mjs`) **only tested functional DOM survival** (`textLength >= 40 && controls >= 2 && overflow <= 2 && consoleErrors === 0`) and captured a single landing screenshot per viewport (`verify-{desktop,tablet,mobile}.png`).
4. AXIS had **no structured multi-dimension visual critique engine** and **no bounded iterative refinement loop** (`RENDER -> CAPTURE -> INSPECT -> CRITIQUE -> MODIFY -> VERIFY`), so first-pass UI compilation was treated as done.

---

## 2. Direct Code & Screenshot Evidence Comparison (V2.0 Arm A vs Arm B)

| Dimension | V2.0 Arm A (`benchmark/v2/arm-a-prompt-only`) | V2.0 Arm B (`benchmark/v2/arm-b-axis`) | Observed Visual Consequence |
| :--- | :--- | :--- | :--- |
| **Focal Hierarchy (`CommandCenterPage.tsx`)** | Opens with an atmospheric hero banner (`orbit-surface orbit-grid-bg`, eyebrow badge `Command Center`, `h2` at `text-xl sm:text-2xl`, subtle glow blur, and clear `Primary` vs `Secondary` button hierarchy). | Flat header (`h2` `fontSize: '1.15rem'`) paired with two identical `btn-secondary` buttons above uniform `orb-kpi` cards. | Arm A establishes immediate visual gravity and primary action clarity; Arm B looks like an unprioritized admin form. |
| **Data Visualization (`Charts.tsx`)** | Distinct visual idioms: `Sparkline` trendlines inside KPI tiles, hoverable SVG `BurndownChart` with linear gradient area fill (`#burnArea`) + ideal dashed/actual series + interactive hover tooltip, and `StatusDonutChart`. | All three chart components (`StatusDistributionSvg`, `PriorityBarsSvg`, `ProjectDeliveryChartSvg`) render static `<rect>` bar charts with zero hover inspection, zero trend curves, and zero geometry variety. | Arm B's Command Center and Analytics screens look repetitive and flat compared to Arm A's multi-idiom telemetry. |
| **Card Control Density (`KanbanBoard.tsx` vs `BoardAndTablePage.tsx`)** | Kanban cards display clean metadata badges (story points, priority pill, label pills, subtasks progress, avatar) with drag-and-drop and click-to-open detail drawer. | `BoardAndTablePage.tsx` embeds raw `<select className="orb-select">` workflow dropdowns directly inside every Kanban card face (and inline styles throughout JSX). | Raw form controls inside every card create heavy visual noise on dense boards (`04-kanban-board.png`). |
| **Surface Contrast & Depth (`01-command-center.png`..`08-analytics.png`)** | Intentional dark Linear-style surface tokens (`orbit-surface`, `orbit-elevated`, `orbit-border`) separating shell, hero, cards, and interactive states cleanly. | Light flat surfaces with minimal elevation separation and uniform rectangular borders across dashboard, board, table, and team queues. | Arm A achieves clear figure-ground separation and scannability across every route. |

---

## 3. Question-by-Question Root-Cause Findings

1. **Failed to infer a suitable design direction?** **Yes.** `crates/axis-graph/src/architecture.rs` generated a minimal `DesignContract` without surface hierarchy rationale, typography scale rules, component language, chart-idiom strategy, or domain adaptation across non-PM product categories.
2. **Failed to plan information architecture?** **Partially.** It emitted 10 `PageContract` entries, but with coarse fields (`purpose`, `widgets`, `interactions`) rather than explicit primary vs. secondary actions, data density budgets, visual hierarchy expectations, and per-viewport layout contracts.
3. **Generated weak or generic component structures?** **Yes.** `BoardAndTablePage.tsx` combined unrelated layout patterns with inline styles and raw `<select>` controls inside cards because AXIS provided zero typed `ComponentHierarchySpec` separating shell, primitives, charts, cards, and detail drawers.
4. **Underdeveloped individual pages & visual hierarchy?** **Yes.** Pages satisfied functional requirement checklists (`REQ-*`) while lacking focal anchor elements, primary CTA emphasis, and clean whitespace separation.
5. **Failed to inspect rendered pages visually?** **Yes.** `axis verify-browser` (`scripts/browser_probe.mjs`) navigated routes only for DOM text/control thresholds (`textLength >= 40 && controls >= 2`) and saved viewport screenshots only of the landing URL—never capturing per-route visual artifacts or measuring typography scale ratio, luminance contrast, card `<select>` clutter, clipping, or SVG chart geometry diversity.
6. **Failed to detect visual weaknesses & iterate after screenshot inspection?** **Yes.** V2.0 had no 12-dimension critique engine, no preservation of before/after iteration evidence, and no mechanism to feed visual findings into corrective `NODE-DYNAMIC` tasks before `axis audit`.
7. **Treated functional compilation/pass as completion?** **Yes.** Once `tsc`, `vitest`, and DOM `browser_probe.mjs` thresholds passed, `VERIF-VISUAL` was stamped complete with zero critique-driven refinement.
8. **Lost UI quality context during graph execution?** **Yes.** `axis task start --all-ready` dispatched dozens of flat `NODE-TASK-*` items without focused per-page or per-component design briefs.

---

## 4. Required V2.1 Architectural Fixes

1. **Richer Domain-Adaptive Frontend Intelligence (`crates/axis-core/src/v2_1.rs` & `crates/axis-graph/src/architecture.rs`)**:
   - Synthesize structured `FrontendIntelligenceProfile`, dependency-ordered `ComponentHierarchySpec`, and 12-field `PageQualityContract` adapted to detected product domains (engineering ops, analytics BI, developer tools, marketplace/CRM, portfolio, or non-UI CLI/backend).
2. **Layered Graph Topology & Focused Execution Context (`crates/axis-graph/src/compiler.rs` & `crates/axis-runtime`)**:
   - Emit ordered frontend graph layers (`NODE-DESIGN-TOKENS` -> `NODE-COMP-SHELL` / `NODE-COMP-PRIMITIVES` -> `NODE-DATA-STORE` -> `NODE-PAGE-*` -> `NODE-CRITIQUE-VISUAL` -> `NODE-REFINE-LOOP` -> `NODE-FINAL-AUDIT`) and expose `axis task brief --node-id <ID>` so every execution agent sees focused requirements, linked contracts, components, and acceptance checks without drowning in unrelated specs.
3. **Multi-Route Visual Capture + Deterministic 12-Dimension Critique (`scripts/browser_probe.mjs` & `crates/axis-verify/src/visual_critique.rs`)**:
   - Capture screenshots across **all critical routes** at Desktop (`1440x1000`) plus Tablet (`768x1024`) and Mobile (`390x844`), measure real DOM/style signals (H1/H2-to-body ratio, WCAG text contrast, clipping/truncation, horizontal overflow on secondary routes, `<select>` clutter inside cards, SVG geometry variety across `<path>`/`<circle>`/`<rect>`, CTA dominance), and emit actionable `VisualFinding`s tied to selectors, viewports, and routes.
4. **Bounded Visual Refinement Loop (`axis verify-visual` / `axis refine` + `axis audit`)**:
   - Automatically preserve Iteration 1..N screenshots, spawn traceable corrective `NODE-DYNAMIC` graph mutations (`apply_graph_mutation`) for unresolved Critical/Major visual defects up to a configured budget, re-render and verify fixes, and block `axis audit` if unresolved Critical/Major visual defects remain.

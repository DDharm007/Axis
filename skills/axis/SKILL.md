---
name: axis
description: Graph-guided, requirement-traceable, visually verified coding-agent execution system with UI Design Intelligence (V0.5.0). Use when planning, designing, implementing, verifying (including 12-dimension visual critique, responsive mobile/tablet composition, browser inspection and bounded refinement loops), recovering, or auditing software projects, and whenever building or improving frontend interfaces that must look deliberately designed rather than generically AI-generated.
---

# AXIS V0.5.0 — UI Design Intelligence, Layered Execution & Visual Refinement

AXIS separates **host LLM reasoning and editing** from **deterministic runtime authority** (`axis` CLI + SQLite graph/architecture/evidence ledger). Never confuse file edits (`COMPLETED`) with fresh verified completion (`VERIFIED`), and never confuse initial compilation with visual quality.

## Skill-Only Use (No Rust Runtime Required)

AXIS also works as guidance alone. If the `axis` CLI is not installed, or the host cannot run it, do **not** stop and do **not** fabricate graph or audit state — switch to skill-only mode and apply the same discipline manually:

1. Keep the user's prompt verbatim and a numbered `REQ-*` checklist in the project (a Markdown file is enough). Mark each item done only when it has fresh evidence.
2. Follow the same sequence without the CLI: design brief → composition contract → implement → build/tests → capture at 1440/768/390/320 → inspect every screenshot → fix → re-capture.
3. Apply the [final design quality checklist](references/design-quality-checklist.md) and the [visual verification protocol](references/visual-verification.md) exactly as written.
4. State clearly what was verified by inspection and what remains unverified. Do not claim `axis audit` evidence that does not exist.

The graph, task-brief and anchored-audit commands assume the CLI; in skill-only mode they are out of scope and must be described as such. If the runtime is added later, it can adopt the workspace and supply deterministic enforcement on top of the same work.

## Core V2.1 Execution Lifecycle

```text
PROMPT -> ANALYZE -> REQUIREMENTS -> LAYERED GRAPH (INTEL + COMPONENTS + 12-POINT PAGE CONTRACTS)
       -> FOCUSED BRIEF PER WAVE -> IMPLEMENT -> RENDER -> CAPTURE -> 12-DIMENSION CRITIQUE
       -> SPAWN CORRECTIVE TASKS -> REFINE -> RE-CAPTURE -> AUDIT (passed=true)
```

1. **Preserve Prompt & Build Layered Frontend Graph**:
   - Run `axis init`, `axis analyze --prompt-file <file>`, and `axis run --prompt-file <file> --mode implement`.
   - Inspect synthesized `frontend_intelligence`, dependency-ordered `component_hierarchy`, and 12-point `page_quality_contracts` via `axis --json architecture --repo .`.
2. **Resolve Ambiguity / Approval Gates Explicitly**:
   - If `NODE-HUMAN-APPROVAL` is `BLOCKED`, approve explicitly via `axis approve --node-id NODE-HUMAN-APPROVAL --note "<decision>"`.
3. **Execute Layered Waves with Focused Task Briefs**:
   - Inspect workspace incrementally (`axis inspect . --incremental`).
   - Before working on each ready wave (`NODE-DESIGN-TOKENS` -> `NODE-COMP-*` & `NODE-DATA-STORE` -> `NODE-COMP-CHARTS` -> `NODE-TASK-*` -> `NODE-PAGE-*`), inspect **focused task briefs**:
     - `axis --json task brief --repo . --all-ready` (or `--node-id <ID>`).
   - Start and complete each ready wave via `axis task start --all-ready` and `axis task complete --all-running`.
   - Enforce component discipline: separate L0..L4 visual surfaces, maintain >= 1.45x heading/body scale ratio, use single dominant Primary CTA per section, render diverse interactive SVG chart idioms (`Sparkline`, `TrendAreaChart`, `DonutChart`, comparison bars), and keep Kanban/summary cards free of raw embedded `<select>` controls.
4. **Build, Unit Test, Typecheck, and Lint via `axis verify`**:
   - Run real unit tests, zero-warning lint, strict TypeScript/compiler checks, and production builds via `axis verify`.
5. **Visual Observation, 12-Dimension Critique & Bounded Iterative Refinement**:
   - Serve the built application locally and run `axis verify-visual --repo . --url <url> --max-iterations 3`.
   - `verify-visual` captures multi-route screenshots (Desktop `1440x1000`, Tablet `768x1024`, Mobile `390x844`) and inspects real DOM/CSS telemetry across all **12 visual dimensions**: Visual hierarchy, Information architecture, Typography, Spacing, Composition, Content density, Component consistency, Interaction clarity, Data visualization, Responsive quality, Accessibility, and Completeness.
   - If any Critical or Major findings are detected, AXIS automatically preserves iteration screenshots (`iter-1/`, `iter-2/`, ...), spawns traceable `NODE-DYNAMIC-*` corrective tasks, and fails `VERIF-VISUAL` until fixed and re-verified (`RENDER -> CAPTURE -> INSPECT -> CRITIQUE -> MODIFY -> VERIFY`).
   - Visually inspect captured screenshots via `read_file` alongside the structured `VisualCritiqueReport`; a screenshot that was only captured is not inspected. Also check mobile `390` **and narrow `320`**: navigation model, search placement, tables, sheets, touch targets, and overflow.
   - Without the runtime, run the portable protocol in [references/visual-verification.md](references/visual-verification.md) and do not claim runtime enforcement.
6. **Fresh Audit & Evidence Chain Integrity**:
   - After final corrective edits, complete dynamic tasks (`axis task complete --all-running`), re-run `axis verify` and `axis verify-visual`, and verify `axis audit` (`passed: true`) + `axis evidence --verify-chain` (`valid: true, anchor_matched: true`).

## UI Design Intelligence (V0.5.0)

When a task involves designing or implementing a frontend, follow [references/implementation-workflow.md](references/implementation-workflow.md) (a 15-step sequence from understanding the product to inspecting the rendered result). Load only the references that fit the task — do not load the whole library for every project.

**Mandatory:** fill [references/design-brief-template.md](references/design-brief-template.md) and read [references/anti-generic-ui.md](references/anti-generic-ui.md) + [references/quality-budgets.md](references/quality-budgets.md) before building any frontend; run [references/design-quality-checklist.md](references/design-quality-checklist.md) before claiming completion.

**Responsive is a composition, not a scale.** Decide desktop **and** mobile layouts together: mobile-first information order, drawer/bottom navigation, full-width search, designed table alternatives, sheet dialogs, 44px touch targets, and zero overflow at 1440/768/390/**320**. A single mobile screenshot is not responsive verification.

**Verify in a real browser.** Run the app, walk every route and viewport, capture genuine screenshots, **open and inspect them**, fix critical/major findings, and re-inspect. Never claim screenshots were inspected if they were only captured; never claim browser/AT checks you did not perform.

| Moment | Load |
| --- | --- |
| Understand product, audience, workflows | [design-intelligence.md](references/design-intelligence.md) |
| Inspect an existing codebase first | [existing-project-awareness.md](references/existing-project-awareness.md) |
| Decide before coding (fill the brief) | [design-brief-template.md](references/design-brief-template.md) |
| Choose or preserve a design language | [design-language-selection.md](references/design-language-selection.md) |
| Chosen language: tactile / frosted / liquid / raw / calm / technical / editorial / retro | [skeuomorphism](references/skeuomorphism.md) · [glassmorphism](references/glassmorphism.md) · [liquid-glass](references/liquid-glass.md) · [brutalism](references/brutalism.md) · [minimalism](references/minimalism.md) · [neo-industrial](references/neo-industrial.md) · [swiss-editorial](references/swiss-editorial.md) · [retro-futurism](references/retro-futurism.md) |
| Type, color, spacing systems | [typography](references/typography.md) · [color-systems](references/color-systems.md) · [spacing-and-layout](references/spacing-and-layout.md) |
| Enforce measurable quality floors | [quality-budgets.md](references/quality-budgets.md) |
| Compose a specific page/route | [page-composition-recipes.md](references/page-composition-recipes.md) |
| Write real data and microcopy | [content-and-microcopy.md](references/content-and-microcopy.md) |
| Components and category composition | [component-design](references/component-design.md) · [product-ui-patterns](references/product-ui-patterns.md) |
| Desktop/tablet/mobile composition, touch, overflow | [responsive-design.md](references/responsive-design.md) |
| Interaction + accessibility acceptance | [interaction-and-accessibility.md](references/interaction-and-accessibility.md) · [micro-interactions](references/micro-interactions.md) · [accessibility](references/accessibility.md) |
| Inspect the real rendered result | [visual-verification.md](references/visual-verification.md) |
| Gate completion | [design-quality-checklist.md](references/design-quality-checklist.md) · [visual-quality-checklist.md](references/visual-quality-checklist.md) |

These references guide the host coding agent's design decisions inside the user's real project; they never override explicit user style requests or the project's existing design system. When the AXIS runtime is active, the 12 dimensions inspected by `axis verify-visual` are the same dimensions detailed in the visual-quality checklist — treat non-passing critique findings as real defects to fix, not cosmetic suggestions.

**Scope:** This is design guidance for the host agent working inside the user's own project, framework, and dependencies. AXIS does not ship a standalone UI builder, a design editor, or a new autonomous agent, and it must not replace a working design system wholesale.

## Detailed References

- Lifecycle & planning modes (`DIRECT` / `COMPACT` / `DEEP` / `REPLAN`): [references/lifecycle.md](references/lifecycle.md)
- Five-dimension unified graph (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`): [references/graph-model.md](references/graph-model.md)
- Evidence chain, freshness & completion gates: [references/verification.md](references/verification.md)
- Failure fingerprinting, retry differentiation & graph evolution: [references/recovery.md](references/recovery.md)

## Final UI Mode (V0.5.0)

V0.5.0 completes the dedicated UI Design Intelligence mode: the design-language library,
typography/layout, responsive composition, components, interaction/accessibility, anti-generic
rules, browser verification, and the design-quality gate are all defined. After this release,
do not start another dedicated UI-mode feature release to add styles or repeat these
improvements; future work is maintenance — bug fixes, reference corrections, compatibility,
performance, security, and small evidence-backed refinements. The skill remains guidance
inside the user's project: it ships no app, builder, editor, or autonomous agent, and never
replaces a working design system without cause.

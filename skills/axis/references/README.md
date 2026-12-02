# AXIS Skill Reference Library

This directory holds the on-demand knowledge loaded by the AXIS skill. `SKILL.md` stays intentionally short; load only the references a specific task needs (progressive disclosure).

## Execution-System References (V2.1)

- [lifecycle.md](lifecycle.md) — Phases and adaptive planning modes (`DIRECT` / `COMPACT` / `DEEP` / `REPLAN`).
- [graph-model.md](graph-model.md) — Five shared-ID graph dimensions (`REQ-*`, `NODE-*`, `CTX-*`, `VERIF-*`).
- [verification.md](verification.md) — Evidence chain, freshness gates, and `COMPLETED != VERIFIED`.
- [recovery.md](recovery.md) — Failure fingerprinting, retry differentiation, graph evolution.

## UI Design Intelligence References (V0.5.0)

### Decide and route

- [design-intelligence.md](design-intelligence.md) — Understand the product, audience, workflows, and constraints before designing.
- [design-language-selection.md](design-language-selection.md) — Select, preserve, or combine a design language without forcing a template.
- [existing-project-awareness.md](existing-project-awareness.md) — Inspect the existing framework, tokens, and conventions before changing UI.
- [design-brief-template.md](design-brief-template.md) — Fill a concrete brief (product, direction, system, structure, risks) before coding.
- [quality-budgets.md](quality-budgets.md) — Measurable type/color/spacing/component/content/motion floors that are defects to fix.

### Design languages (load only the chosen direction)

- [skeuomorphism.md](skeuomorphism.md) — Tactile, physical-looking interfaces.
- [glassmorphism.md](glassmorphism.md) — Translucent, frosted surfaces with readable contrast.
- [liquid-glass.md](liquid-glass.md) — Fluid, optically layered translucent surfaces.
- [brutalism.md](brutalism.md) — Bold, high-contrast, deliberately raw structure.
- [minimalism.md](minimalism.md) — Restrained, typography-led, whitespace-driven composition.
- [neo-industrial.md](neo-industrial.md) — Technical, dense, precision-oriented operations UI.
- [swiss-editorial.md](swiss-editorial.md) — Grid-driven, typographic, editorial composition.
- [retro-futurism.md](retro-futurism.md) — Period-inspired, technical, coherently futuristic UI.

### Foundational systems

- [typography.md](typography.md) — Type selection, hierarchy, pairing, and responsive type.
- [color-systems.md](color-systems.md) — Cohesive palettes, semantic colors, surfaces, and themes.
- [spacing-and-layout.md](spacing-and-layout.md) — Spacing scales, grids, containers, and layout archetypes.

### Components and product composition

- [component-design.md](component-design.md) — Component states, variants, and shared-language discipline.
- [page-composition-recipes.md](page-composition-recipes.md) — Concrete region maps for each route archetype (dashboard, list-detail, table, board, editor, editorial, auth, settings).
- [content-and-microcopy.md](content-and-microcopy.md) — Real data, labels, and empty/loading/error microcopy.
- [product-ui-patterns.md](product-ui-patterns.md) — Category-specific composition (SaaS, dev tools, marketplaces, portfolios, ...).
- [anti-generic-ui.md](anti-generic-ui.md) — Mandatory rules to avoid generic AI-generated interface clichés.

### Interaction, responsiveness, accessibility

- [micro-interactions.md](micro-interactions.md) — Purposeful motion, feedback, and reduced-motion support.
- [responsive-design.md](responsive-design.md) — Per-viewport composition: navigation models, mobile-first order, tables, sheets, touch, overflow at 390/320.
- [accessibility.md](accessibility.md) — Semantics, keyboard, contrast, focus, and assistive behavior.
- [interaction-and-accessibility.md](interaction-and-accessibility.md) — One acceptance procedure across pointer, keyboard, and touch paths.

### Execute and inspect

- [implementation-workflow.md](implementation-workflow.md) — The 15-step frontend build sequence.
- [visual-verification.md](visual-verification.md) — Portable browser inspection protocol, evidence format, and honesty rules.
- [design-quality-checklist.md](design-quality-checklist.md) — Concise working checklist to gate completion.
- [visual-quality-checklist.md](visual-quality-checklist.md) — Inspection checklist aligned to the `axis verify-visual` 12 dimensions.

## Loading Rules

1. Always fill `design-brief-template.md` and read `anti-generic-ui.md` + `quality-budgets.md` before building any frontend.
2. Read `design-intelligence.md` and `existing-project-awareness.md` before choosing a direction.
3. Load exactly one design-language reference unless the product is deliberately hybrid.
4. Load `typography.md`, `color-systems.md`, and `spacing-and-layout.md` for any non-trivial interface.
5. Compose each route with `page-composition-recipes.md` (desktop and mobile together) and write real content per `content-and-microcopy.md`.
6. Load category guidance from `product-ui-patterns.md` for the matching product type.
7. Load `micro-interactions.md`, `responsive-design.md`, `accessibility.md`, and `interaction-and-accessibility.md` for any interactive product.
8. Run `visual-verification.md` with the real app, then gate completion with `design-quality-checklist.md` and `visual-quality-checklist.md`.

## Validating This Library

After editing `SKILL.md` or any reference, run:

```bash
node scripts/validate_skill.mjs
```

It checks frontmatter, resolves every cited reference, flags orphan files, and enforces each design-language section contract (philosophy, typography, color, layout, surfaces, components, interaction, motion, responsive, accessibility, mistakes, checklist).

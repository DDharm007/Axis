# AXIS UI Design Intelligence (V0.5.0)

AXIS UI Design Intelligence is a progressive-disclosure reference layer inside the existing AXIS skill. It makes supported coding agents better at designing and implementing frontend interfaces inside the user's own project — so results look deliberately designed rather than generically AI-generated.

It is **not** a new app, a standalone UI builder, a design editor, a new framework, or an autonomous agent. It upgrades design guidance while preserving the AXIS runtime, requirement traceability, and host integrations.

## Using It Without Rust

The UI guidance does not require the Rust runtime. Point any web-capable coding agent at the repository and load the skill:

```text
Load the AXIS skill from https://github.com/DDharm007/Axis
Start with skills/axis/SKILL.md, then load the reference files it points to.
Use the skill in this project to build <what I want>.
```

`SKILL.md` documents a **skill-only mode**: when the `axis` CLI is unavailable, the agent keeps the requirement checklist, design brief, composition contract, four-viewport capture, screenshot inspection and final quality checklist, and explicitly does not claim CLI audit evidence. Install the runtime only when deterministic graph scheduling and anchored audits are wanted.

V0.5.0 is the **final dedicated UI-mode release**. It closes the V0.4.0 gaps: per-viewport mobile/tablet composition, category-specific typography and composition, per-component state and mobile-variant contracts, one interaction/accessibility acceptance procedure, a portable browser-inspection protocol, a concise completion checklist, and a six-category three-arm benchmark.

## What It Does

- Helps the host agent understand the product, audience, and workflows before designing.
- Selects an appropriate design language when none is specified, and preserves explicit requests.
- Provides dedicated design-language references, foundational systems (type/color/space), component rules, category composition, and anti-generic rules.
- Guides a 15-step implementation workflow ending in inspecting the *rendered* result.
- Aligns its quality checklist to the same 12 dimensions `axis verify-visual` already inspects.

## Supported Design Languages

| Language | Reference |
| --- | --- |
| Skeuomorphism | [skeuomorphism.md](../skills/axis/references/skeuomorphism.md) |
| Glassmorphism | [glassmorphism.md](../skills/axis/references/glassmorphism.md) |
| Liquid Glass | [liquid-glass.md](../skills/axis/references/liquid-glass.md) |
| Brutalism | [brutalism.md](../skills/axis/references/brutalism.md) |
| Minimalism | [minimalism.md](../skills/axis/references/minimalism.md) |
| Neo-Industrial | [neo-industrial.md](../skills/axis/references/neo-industrial.md) |
| Swiss / Editorial | [swiss-editorial.md](../skills/axis/references/swiss-editorial.md) |
| Retro-Futurism | [retro-futurism.md](../skills/axis/references/retro-futurism.md) |

New languages can be added as additional reference files plus a row in `design-language-selection.md`, without changing `SKILL.md`.

## How Design Selection Works

See [design-language-selection.md](../skills/axis/references/design-language-selection.md). Precedence:

1. **Explicit user style wins.**
2. **Existing product identity wins over novelty.**
3. **Otherwise infer** from product category and audience using the selection matrix.
4. **Record the choice** and keep it consistent.

The skill selects one primary "spine" language; accents from other languages are used sparingly and named explicitly. It does not stack languages or force one template onto every product.

## How to Request a Specific Style

Name the language (or its defining traits) in the prompt, for example: *"Build a premium audio EQs rack using skeuomorphism."* The agent loads that reference and preserves it. If the request has a genuine accessibility conflict, it resolves it with the least invasive adjustment and flags it.

If no style is named, the agent infers a direction and states its choice and rationale.

## Adapting to Existing Projects

See [existing-project-awareness.md](../skills/axis/references/existing-project-awareness.md). Before changing UI, the agent inspects the framework, component library, styling approach, tokens, typography, routes, brand, and responsive behavior. It **extends** a working design system rather than replacing it, reuses existing tokens/primitives, follows project conventions, and avoids unrelated backend changes or unnecessary dependencies.

## Preventing Generic Interfaces

See [anti-generic-ui.md](../skills/axis/references/anti-generic-ui.md) — a mandatory reference. It catalogs 18 common AI-generated clichés (generic stat-card dashboards, unjustified purple gradients, decorative charts without data, fake content, nonfunctional controls, repeated identical layouts, etc.) and applies a four-question triage: does it serve a function, is it product-specific, is it consistent, would removing it lose information? Patterns that fail are replaced with product-specific decisions.

## Responsive & Accessible By Default

- Responsive guidance ([responsive-design.md](../skills/axis/references/responsive-design.md)) is a per-viewport **composition contract**: mobile-first information order, desktop→tablet→mobile transformations, drawer/bottom navigation, full-width search, designed table alternatives, sheet dialogs, touch targets, safe areas, and zero overflow at 1440 / 768 / 390 / **320**.
- Interaction and accessibility share one acceptance procedure ([interaction-and-accessibility.md](../skills/axis/references/interaction-and-accessibility.md)) across pointer, keyboard, and touch paths: focus management, validation, live regions, contrast, targets, zoom, and reduced motion.
- The accessibility reference ([accessibility.md](../skills/axis/references/accessibility.md)) retains the deeper semantics/ARIA guidance.

## Improving Component Quality

See [component-design.md](../skills/axis/references/component-design.md). Components share one design language while differing by purpose and hierarchy. The reference adds a **per-component obligation table** (states + mobile variant for tables, dialogs, drawers, search, navigation, kanban, charts, forms, and data states), explicit loading and error contracts, and a consistency audit procedure. Decorative or non-functional controls are prohibited.

## Typography and Composition Depth

- [typography.md](../skills/axis/references/typography.md) adds category display strategies (editorial, analytics, developer, operations, commerce, creative), data/numeric typography, a mobile type scale, and an audit procedure.
- [page-composition-recipes.md](../skills/axis/references/page-composition-recipes.md) adds a category→composition routing table and requires mobile composition to be decided with desktop.

## Final Verification

- [visual-verification.md](../skills/axis/references/visual-verification.md) defines the portable 11-step browser protocol, the captured-≠-inspected rule, a defect-log format, evidence layout, and honesty rules.
- [design-quality-checklist.md](../skills/axis/references/design-quality-checklist.md) is the concise working checklist (design, typography, layout, components, responsiveness, functionality, accessibility, final quality) used to gate completion.

## Integration With the AXIS Runtime

When the runtime is active, the workflow maps onto the existing execution graph: design steps inform `axis analyze`/`architecture`; implementation waves use `axis task brief` + `axis task start/complete`; inspection uses `axis verify-visual` (multi-route capture, 12-dimension critique, bounded refinement, `NODE-DYN-*` corrective tasks); completion requires `axis verify` + `axis audit` + evidence-chain verification. Where the skill runs standalone, these steps are portable guidance and do not claim runtime enforcement.

## Validation Status (Honest)

- **Structural validation:** `node scripts/validate_skill.mjs` passes — `SKILL.md` frontmatter and required UI sections are present, all cited references resolve, no orphan references, and every design-language reference satisfies its per-language section contract.
- **Benchmark coverage:** the V3 benchmark (V0.4.0) tested one application category. The V0.5.0 benchmark adds six independent categories (developer platform, operations dashboard, marketplace, creative application, editorial site, analytics product) across three arms, with real screenshots and measured telemetry. See [benchmark/v0.5](../benchmark/v0.5/README.md).
- **Per-language build tests:** V0.5.0 does not claim a dedicated screenshot build for each of the eight design languages individually; the six-category benchmark exercises representative languages (neo-industrial, Swiss/editorial, minimalism, retro-futurist, warm editorial commerce, technical developer UI). No fabricated screenshots or results are included.

## Reference Index

The full library index (execution-system references + UI Design Intelligence references) is at [skills/axis/references/README.md](../skills/axis/references/README.md). `SKILL.md` remains concise and loads only the references a task needs.

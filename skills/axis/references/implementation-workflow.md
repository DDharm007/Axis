# Implementation Workflow — From Understanding to Inspected Result

> Follow this sequence for frontend work. It is guidance for the host coding agent inside
> the user's project — not a separate app or runtime.

## The 15 Steps

1. **Understand the product.** Category, audience, purpose, workflows, brand, constraints
   (see [design-intelligence.md](design-intelligence.md)).
2. **Inspect the existing project.** Framework, components, tokens, routes, conventions
   (see [existing-project-awareness.md](existing-project-awareness.md)).
3. **Confirm the visual direction.** Honor an explicit style request; otherwise infer and
   state the choice; do not default every product to the last style you used.
4. **Select or preserve the design language.** One spine via
   [design-language-selection.md](design-language-selection.md).
5. **Establish the system.** Typography, color, spacing, surfaces, and component rules
   (see [typography.md](typography.md), [color-systems.md](color-systems.md),
   [spacing-and-layout.md](spacing-and-layout.md)).
6. **Plan the information architecture.** Entities, navigation model, route/page list,
   primary action per screen.
7. **Design page composition — desktop and mobile together.** Choose a category/archetype
   per route from [page-composition-recipes.md](page-composition-recipes.md) and
   [product-ui-patterns.md](product-ui-patterns.md); define the mobile order and
   replacements at the same time (see [responsive-design.md](responsive-design.md)).
8. **Implement reusable components.** Primitives first, with complete states and their
   mobile variants (see [component-design.md](component-design.md)).
9. **Implement complete pages.** Every page is a full experience — no placeholders, real
   data, real empty/loading/error states.
10. **Implement real interactions.** Working create/edit/delete/search/filter/sort; mobile
    navigation, sheets, and menus; purposeful motion (see [micro-interactions.md](micro-interactions.md)
    and [interaction-and-accessibility.md](interaction-and-accessibility.md)).
11. **Implement responsive behavior.** Compose per viewport per
    [responsive-design.md](responsive-design.md); test 1440/768/390 **and 320**, including
    intermediate widths.
12. **Inspect the rendered application.** Run the real app, open a real browser, walk every
    route, and look at the output — not just the code (see
    [visual-verification.md](visual-verification.md)).
13. **Identify visual and usability weaknesses.** Use
    [design-quality-checklist.md](design-quality-checklist.md), the 12 dimensions in
    [visual-quality-checklist.md](visual-quality-checklist.md), and the keyboard/pointer/
    touch procedure.
14. **Correct the weaknesses at the root.** Fix composition, tokens, states, and mobile
    variants; re-render and re-inspect the affected routes at the same viewports.
15. **Verify functionality, accessibility, and responsiveness.** Tests, keyboard, contrast,
    viewports; record what was actually tested; then confirm done.

## Verification gate

Do not report completion from a single screenshot, a passing build, or automated metrics
alone. Completion requires: every route inspected at 1440/768/390 (+320), key interactions
exercised, critical/major findings fixed and re-inspected, and remaining limitations stated
honestly. See [visual-verification.md](visual-verification.md).

## Integration with the AXIS Runtime

Where the runtime is active, these steps map onto the execution graph:

- Steps 1–7 inform `axis analyze` / `architecture` and the layered graph
  (`NODE-DESIGN-TOKENS` → `NODE-COMP-*` → `NODE-PAGE-*`).
- Steps 8–11 are the implementation waves, driven by `axis task brief` and completed via
  `axis task start/complete`.
- Steps 12–14 are `axis verify-visual` (multi-route capture + 12-dimension critique +
  bounded refinement, spawning `NODE-DYN-*` corrective tasks), still followed by human
  inspection of the captured screenshots.
- Step 15 is `axis verify` + `axis audit` + `axis evidence --verify-chain`.

Preserve requirement traceability: design decisions that matter should be linked to traced
requirements. Where the skill runs standalone through a host without the runtime, follow
these steps as portable guidance and do not claim runtime enforcement.

## Working Discipline

- Do the system (step 5) before the pages (steps 8–9); retrofitting tokens later is costly.
- Decide mobile composition at desktop time; retrofitting mobile later produces a shrunk
  desktop.
- Build primitives once and reuse; avoid one-off components.
- Keep every control honest — if it looks interactive, it works.
- Inspect the real rendered result; code review alone misses visual defects.
- Iterate: render → critique → fix → re-render. Do not declare completion on first paint.

## Definition of Done (UI)

- All routes/pages are complete, not placeholders.
- Real, interconnected data; accurate computed values; real empty/loading/error states.
- One coherent design language applied consistently.
- Components share one system and expose full states, including mobile variants.
- Responsive at desktop/tablet/mobile (1440/768/390/320) with no overflow/clipping and a
  designed mobile composition.
- Accessible: keyboard, contrast, focus, semantics, touch targets, reduced motion.
- Rendered result inspected at every viewport and refined against the checklists.

## Anti-Patterns

- Jumping to code without understanding the product or project.
- Building pages before the token/component system.
- Treating mobile/tablet as scaled-down desktop.
- Placeholder pages, fake data, or dead controls.
- Only compiling/typechecking and never viewing the rendered UI.
- Claiming screenshots were inspected when they were only captured.
- Skipping responsive and accessibility passes.

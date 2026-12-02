# Implementation Workflow — From Understanding to Inspected Result

> Follow this sequence for frontend work. It is guidance for the host coding agent inside the user's project — not a separate app or runtime.

## The 15 Steps

1. **Understand the product.** Category, audience, purpose, workflows, brand, constraints (see [design-intelligence.md](design-intelligence.md)).
2. **Inspect the existing project.** Framework, components, tokens, routes, conventions (see [existing-project-awareness.md](existing-project-awareness.md)).
3. **Confirm the visual direction.** Honor an explicit style request; otherwise infer and state the choice.
4. **Select or preserve the design language.** One spine via [design-language-selection.md](design-language-selection.md).
5. **Establish the system.** Typography, color, spacing, surfaces, and component rules (see [typography.md](typography.md), [color-systems.md](color-systems.md), [spacing-and-layout.md](spacing-and-layout.md)).
6. **Plan the information architecture.** Entities, navigation model, route/page list, primary action per screen.
7. **Design page composition.** Choose an archetype per page from [product-ui-patterns.md](product-ui-patterns.md); sketch region layout and hierarchy.
8. **Implement reusable components.** Primitives first, with complete states (see [component-design.md](component-design.md)).
9. **Implement complete pages.** Every page is a full experience — no placeholders, real data.
10. **Implement real interactions.** Working create/edit/delete/search/filter/sort; purposeful motion (see [micro-interactions.md](micro-interactions.md)).
11. **Implement responsive behavior.** Adapt hierarchy per [responsive-design.md](responsive-design.md); test 1440/768/390.
12. **Inspect the rendered application.** Run it, view in a browser, read real screenshots — not just code.
13. **Identify visual and usability weaknesses.** Use [visual-quality-checklist.md](visual-quality-checklist.md) and the 12 dimensions.
14. **Correct the weaknesses.** Fix hierarchy, spacing, contrast, overflow, states; re-render.
15. **Verify functionality, accessibility, and responsiveness.** Tests, keyboard, contrast, viewports; then confirm done (see [accessibility.md](accessibility.md)).

## Integration with the AXIS Runtime

Where the runtime is active, these steps map onto the execution graph:

- Steps 1–7 inform `axis analyze` / `architecture` and the layered graph (`NODE-DESIGN-TOKENS` → `NODE-COMP-*` → `NODE-PAGE-*`).
- Steps 8–11 are the implementation waves, driven by `axis task brief` and completed via `axis task start/complete`.
- Steps 12–14 are `axis verify-visual` (multi-route capture + 12-dimension critique + bounded refinement, spawning `NODE-DYN-*` corrective tasks).
- Step 15 is `axis verify` + `axis audit` + `axis evidence --verify-chain`.

Preserve requirement traceability: design decisions that matter should be linked to traced requirements. Where the skill runs standalone through a host without the runtime, follow these steps as portable guidance and do not claim runtime enforcement.

## Working Discipline

- Do the system (step 5) before the pages (steps 8–9); retrofitting tokens later is costly.
- Build primitives once and reuse; avoid one-off components.
- Keep every control honest — if it looks interactive, it works.
- Inspect the real rendered result; code review alone misses visual defects.
- Iterate: render → critique → fix → re-render. Do not declare completion on first paint.

## Definition of Done (UI)

- All routes/pages are complete, not placeholders.
- Real, interconnected data; accurate computed values; real empty/error states.
- One coherent design language applied consistently.
- Components share one system and expose full states.
- Responsive at desktop/tablet/mobile with no overflow/clipping.
- Accessible: keyboard, contrast, focus, semantics.
- Rendered result inspected and refined against the checklist.

## Anti-Patterns

- Jumping to code without understanding the product or project.
- Building pages before the token/component system.
- Placeholder pages, fake data, or dead controls.
- Only compiling/typechecking and never viewing the rendered UI.
- Skipping responsive and accessibility passes.

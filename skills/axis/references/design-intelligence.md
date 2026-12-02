# Design Intelligence — Understand Before You Design

Good interfaces are decided, not decorated. Before writing a component, the host coding agent must understand what the product is, who uses it, and what the user is trying to accomplish. This reference is the entry point to AXIS UI Design Intelligence.

## The Core Question Set

Answer these in your own reasoning (recording only the ones that carry risk or ambiguity) before touching UI code:

1. **Product category** — SaaS dashboard, developer tool, marketplace, editorial site, creative app, operations console, etc.
2. **Target audience** — experts using it daily, casual first-time users, buyers, operators, creators.
3. **Product purpose** — the single job the interface must make effortless.
4. **User expectations** — what this audience already expects from tools in this category.
5. **Primary workflows** — the 1–3 task loops the interface exists to support.
6. **Application complexity** — single screen, multi-route app, dense console, marketing site.
7. **Information architecture** — entities, relationships, and the navigation model they imply.
8. **Navigation requirements** — global nav, sidebar, tabs, command palette, breadcrumbs.
9. **Important content** — data, text, and actions that must be prominent.
10. **Interaction patterns** — create/edit/delete, search, filter, sort, compare, monitor.
11. **Brand personality** — serious, playful, technical, editorial, premium, minimal.
12. **Visual direction** — requested style, or a direction inferred from the above.
13. **Accessibility requirements** — contrast, keyboard, motion sensitivity, semantic needs.
14. **Responsive behavior** — which content must survive at tablet and mobile widths.

## Decision Discipline

- **The product decides the design, not the template.** Never start from "a dashboard with four stat cards." Start from the workflow and build up.
- **Honor explicit style requests.** If the user names a design language (skeuomorphic audio tool, brutalist dev platform), preserve it and load the matching reference.
- **Infer coherently when style is unspecified.** Use [design-language-selection.md](design-language-selection.md) to choose a direction that fits the product and audience.
- **Do not ask unnecessary questions.** Make reasonable, defensible decisions and record them. Reserve questions for genuinely blocking ambiguity (e.g., conflicting brand constraints).
- **Record assumptions where they matter.** For AXIS-tracked runs, capture material design assumptions as requirements/decisions so they remain traceable.

## Translate Understanding into Structure

Map the answers to concrete decisions:

| Understanding | Drives |
| --- | --- |
| Primary workflow | Page hierarchy, primary CTA placement, default route |
| Audience expertise | Density, jargon, onboarding, keyboard shortcuts |
| Entity relationships | Navigation model, detail vs. list patterns |
| Important content | Layout emphasis, visual hierarchy, data visualization choice |
| Brand personality | Typography, color, surface treatment, motion restraint |
| Accessibility needs | Contrast targets, focus behavior, reduced-motion fallbacks |

## Output of This Step

Before implementation you should be able to state, in a few sentences:

- What the product is and who it is for.
- The primary workflow and the primary action on each key screen.
- The chosen design direction (or explicit user-provided one) and why.
- The information architecture and navigation model.
- The responsive priorities (what collapses, what stays).

## Common Failure Modes

- Jumping straight to components without naming the workflow.
- Defaulting to a sidebar + card grid for every product type.
- Treating every page as the same template.
- Ignoring the audience's existing mental model of this kind of tool.
- Silently overriding an explicit style request.

## Handoff

Once this is done, proceed to [design-language-selection.md](design-language-selection.md), then to [existing-project-awareness.md](existing-project-awareness.md) before changing an existing codebase.

# Existing Project Awareness — Respect the Codebase First

> Before changing UI, understand what is already there. Extend working systems; don't bulldoze them.

## Purpose

Prevent the host agent from imposing a new design system on an existing product. New UI guidance must integrate with the project's real framework, tokens, and conventions.

## Inspect Before You Touch

Identify, by reading the code (not assuming):

- **Framework & routing** — React/Vue/Svelte/Angular/etc., router, page structure.
- **Component library** — design system, UI kit, headless primitives in use.
- **Styling system** — CSS modules, Tailwind, Sass, CSS-in-JS, plain CSS, tokens.
- **Design tokens** — colors, spacing, typography variables already defined.
- **Typography** — font families, scales, weights in use.
- **Routes / pages** — the real navigation and information architecture.
- **Brand identity** — logo, palette, voice, imagery.
- **Responsive behavior** — existing breakpoints and patterns.
- **State & data** — stores, persistence, data shapes.
- **Conventions** — file layout, naming, lint rules, formatting.

Use `axis inspect . --incremental` when the AXIS runtime is active to inventory the codebase quickly.

## Integration Rules

- **Extend, don't replace.** Keep a working design system; add to it. Only replace when it is genuinely broken or the user asks.
- **Reuse tokens and components.** Read existing tokens before inventing new colors/spacing/type.
- **Match conventions.** Follow the project's naming, file structure, styling approach, and lint rules.
- **Don't change unrelated backend behavior.** UI work stays UI work.
- **Don't add dependencies without genuine need** (and never for a one-off); prefer what the project already uses.
- **Preserve explicit constraints.** Honor brand rules, accessibility targets, and user instructions.

## When to Introduce Something New

Allowed when:

- The existing pattern cannot meet the requirement.
- The user asks for it.
- It is a small, additive primitive aligned with existing tokens.

Before introducing, state the rationale and keep it consistent with the surrounding system.

## Reading an Unfamiliar Codebase

1. Find the app entry and routing.
2. Locate the styling/token layer.
3. Identify the component library and its primitives.
4. Read 2–3 existing pages to learn composition and conventions.
5. Note responsive patterns and breakpoints.
6. Then plan changes that fit.

## Anti-Patterns

- Importing a brand-new component library into a project that has one.
- Hard-coding colors/spacing that ignore existing tokens.
- Rewriting pages to a personal style instead of the product's.
- Touching backend/data logic during a UI task.
- Silent dependency additions.

## Checklist

- [ ] Framework, styling, tokens, and components identified.
- [ ] Existing brand and typography respected.
- [ ] Conventions (naming, files, lint) followed.
- [ ] New additions reuse existing tokens/primitives.
- [ ] No unrelated backend changes; no needless dependencies.
- [ ] Explicit user constraints preserved.

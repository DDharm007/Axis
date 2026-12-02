# Design Language Selection — Choose or Preserve

This reference turns product understanding into a design direction. It is the routing hub for the design-language references. Select one primary direction; combine only when the product genuinely warrants it.

## Rules of Precedence

1. **Explicit user style wins.** If the user specifies a style, load that reference and preserve it. Do not substitute your preference.
2. **Existing product identity wins over novelty.** In an existing codebase, extend the established language rather than replacing it (see [existing-project-awareness.md](existing-project-awareness.md)).
3. **Otherwise infer from product + audience.** Use the selection matrix below.
4. **Record the choice and the rationale.** Make the direction explicit so later work stays consistent.

## Selection Matrix

| Signal from the product | Recommended direction | Reference |
| --- | --- | --- |
| Audio production, instrument plugin, device simulator, physical control panel | Skeuomorphism | [skeuomorphism.md](skeuomorphism.md) |
| Analytics/modern SaaS where depth and layering aid comprehension and the brand is light/premium | Glassmorphism | [glassmorphism.md](glassmorphism.md) |
| Creative application, premium consumer product, media editing where surfaces feel alive and fluid | Liquid Glass | [liquid-glass.md](liquid-glass.md) |
| Developer platform, indie/expressive brand, content-forward site that wants raw structure | Brutalism | [brutalism.md](brutalism.md) |
| Premium editorial site, focused productivity tool, content-first product wanting calm hierarchy | Minimalism | [minimalism.md](minimalism.md) |
| Operations console, monitoring, trading, industrial/technical tooling with dense data | Neo-Industrial | [neo-industrial.md](neo-industrial.md) |
| Editorial/magazine, portfolio, documentation, brand site driven by grid and type | Swiss / Editorial | [swiss-editorial.md](swiss-editorial.md) |
| Games, tech-forward brand with a period motif, experimental marketing, sci-fi product | Retro-Futurism | [retro-futurism.md](retro-futurism.md) |

If several rows fit, pick the direction that best serves the **primary workflow**, and borrow only specific techniques (not full languages) from the others.

## Hard Constraints on Selection

- **Do not force every project into one language.** A dashboard-heavy app and an editorial site must not look the same.
- **Do not stack languages.** "Glassmorphic brutalist minimalism" is not a direction; it is indecision. Choose one spine.
- **Do not select a language that fights the content.** Dense operational data wants legibility, not heavy glass; long-form reading wants calm, not neon.
- **Do not use a language as an excuse for incompleteness.** A minimal page is still a complete page.

## How to Combine (Sparingly)

Legitimate hybrid cases exist, but they must be intentional and subordinate to one spine:

- **Glass over a technical shell** — neo-industrial layout with a few glass overlays for transient surfaces only.
- **Editorial within minimal** — a minimalist product site using Swiss grid discipline for its marketing pages.
- **Skeuomorphic accents inside a modern tool** — physical toggle metaphors on an otherwise flat control surface.

Name the spine explicitly, and keep accents to a small, consistent set of surfaces.

## Per-Language Contract

Every design-language reference includes: philosophy, visual characteristics, typography, color strategy, layout principles, surfaces/materials, component design, interaction behavior, motion, responsive considerations, accessibility, appropriate products, common mistakes, and implementation guidance. Load the full reference for the chosen spine; do not paraphrase from memory.

## If the User Specifies a Style

- Load the matching reference even if it is not your first choice.
- Preserve the request exactly in spirit; honor its defining traits.
- Flag only genuine conflicts (e.g., a requested effect that breaks accessibility) and resolve them with the least invasive adjustment.

## If No Style Is Specified

- Infer from the matrix, state the choice, and proceed.
- Prefer the direction that maximizes usability for the primary workflow over the one that is merely trendy.
- Re-evaluate during visual inspection: if the rendered result looks generic, revisit the choice rather than piling on decoration.

## Extensibility

New design languages can be added as additional reference files and a new matrix row without rewriting this document or `SKILL.md`. Keep the per-language contract consistent so the library stays uniform.

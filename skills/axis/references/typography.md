# Typography — The Backbone of Visual Quality

> Typography is the product's voice. Choose deliberately, set a clear hierarchy, and keep it readable.

## Purpose

Define how type is selected and applied so an interface reads as designed rather than defaulted. Typography carries hierarchy, brand, and legibility — often more than color or imagery.

## Roles and Families

Use the fewest roles that give a real hierarchy:

- **Display** — large headlines, hero moments, editorial statements.
- **Heading** — section and page titles (H1–H3).
- **Body** — paragraphs and primary reading.
- **UI** — labels, buttons, navigation, dense controls.
- **Mono** — code, IDs, timestamps, tabular numerals.

A single versatile family can cover several roles via weights; two families (one display/one text) is a safe pairing. Add a mono only when there is technical content.

## Font Pairing Discipline

- **One family**: safest; use a wide weight/width range for contrast.
- **Display + Text**: pair a characterful display face with a neutral, highly readable text face.
- **Sans + Mono**: for technical products; keep body sans, use mono for data/code.
- Pair on *contrast with harmony*: distinguish roles by style without clashing. Share a rhythm (caps height, proportion) where possible.

Avoid random pairings; if unsure, use a single well-made family across weights.

## Hierarchy

- Establish a modular scale (e.g., 1.125–1.333 ratio) and stick to it.
- Keep a strong heading-to-body ratio. AXIS visual checks expect roughly **≥ 1.45×**; 1.6–2.0× reads clearly across most products.
- Differentiate with size **and** weight/space, not many colors.
- Limit levels (typically 4–6). More levels rarely help.

```css
:root {
  --font-sans: "Inter", system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --step--1: clamp(0.83rem, 0.8rem + 0.15vw, 0.9rem);
  --step-0:  clamp(1rem, 0.95rem + 0.25vw, 1.05rem);
  --step-2:  clamp(1.4rem, 1.2rem + 1vw, 1.75rem);
  --step-4:  clamp(2rem, 1.5rem + 2.5vw, 3rem);
}
body { font-family: var(--font-sans); font-size: var(--step-0); line-height: 1.6; }
h1 { font-size: var(--step-4); line-height: 1.05; letter-spacing: -0.02em; }
```

## Line Height, Measure, Tracking

- **Line height**: body ~1.5–1.7; large display ~1.0–1.15; dense UI ~1.2–1.4.
- **Measure**: body lines ~60–75 characters; avoid full-width paragraphs on wide screens.
- **Tracking**: slightly tight for large headlines (−0.01 to −0.03em); slightly open for small caps/labels; never crush body text.
- **Paragraph spacing**: prefer space between blocks over first-line indents in UI.

## Numeric and Technical Type

- Use **tabular numerals** (`font-variant-numeric: tabular-nums`) wherever numbers align in columns.
- Use a **mono** face for code, IDs, and hashes; keep prose in the sans/text face.
- Align units and values consistently in dense data.

## Responsive Typography

- Use fluid type with `clamp()`; scale display down gracefully, never below readability.
- Preserve measure on mobile with max-width and comfortable line height.
- Re-test hierarchy at each breakpoint; do not let display type overflow.

## Accessibility

- Body text ≥ ~16px; never use < 12px for important content.
- Maintain ≥ 4.5:1 contrast for text (≥ 3:1 for large text).
- Allow text resize to 200% without loss of content/function.
- Prefer real text over text-in-images; preserve semantic heading order.

## Avoid

- Too many families or inconsistent weights.
- Random heading sizes with no scale.
- Poor line lengths (too wide or too narrow).
- Excessive letterspacing, especially on body text.
- Unreadable small text or low-contrast labels.
- Unnecessary ALL-CAPS for long strings.

## Preserving Existing Typography

In an existing project, identify the brand type system first. If it is intentional, keep it and work within it (see [existing-project-awareness.md](existing-project-awareness.md)). Do not introduce web-font downloads without a genuine need or the user's consent.

## Checklist

- [ ] Roles are limited and consistent.
- [ ] Heading/body scale ratio is clearly visible (≈ ≥ 1.45×).
- [ ] Body measure and line height are comfortable.
- [ ] Numbers align with tabular numerals in data views.
- [ ] Type scales fluidly and stays readable at all breakpoints.
- [ ] Contrast and resize behavior meet accessibility targets.

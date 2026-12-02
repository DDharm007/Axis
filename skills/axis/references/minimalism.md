# Minimalism — Calm, Typography-Led Clarity

> Remove until only what matters remains: whitespace, restrained color, precise alignment, and complete content.

## When to use

- Premium editorial sites, documentation, and content-first products.
- Focused productivity tools where the task should dominate the chrome.
- Brands whose identity is calm, confident, and refined.
- Any interface where clarity and speed of comprehension are paramount.

Minimalism is *not* an excuse for empty pages or missing content. A minimal interface must still be complete and usable.

## Design philosophy

Minimalism is subtraction with purpose. Every element earns its place; whitespace is structure, not void; typography carries the design. The discipline is restraint — but completeness and usability come first.

## Visual characteristics

- Generous, intentional whitespace and rhythm.
- A near-monochrome palette with one considered accent.
- Precise alignment and consistent spacing.
- Subtle or absent borders/shadows; separation via space and type.
- Clean, quiet surfaces that let content lead.

## Typography

- Typography is the primary visual system: a refined, well-paired type stack.
- Strong but restrained hierarchy via size, weight, and space — not color or decoration.
- Comfortable body measure (≈ 60–75 characters), generous line height (1.5–1.7).
- Precise tracking; avoid excessive letterspacing and unnecessary uppercase.

## Color strategy

- Near-white or near-black base with layered neutral greys for hierarchy.
- One accent, used sparingly for primary action and key emphasis.
- Text hierarchy via contrast steps (primary/secondary/muted), not many hues.
- Ensure muted text still meets contrast; "subtle" must remain legible.

## Layout principles

- Strong grid and consistent spacing scale; alignment is visible even when invisible.
- Content-first: one primary column or a small, well-justified set of regions.
- Whitespace groups and separates; use scale and rhythm for section hierarchy.
- Navigation is quiet but complete; avoid hiding essential wayfinding.

## Surfaces & materials

- Flat surfaces; minimal elevation. When depth is needed, use one soft shadow level.
- Hairline borders for subtle separation; consistent radii if any.
- Avoid texture and gradients unless they serve content directly.

```css
:root {
  --space-1: 0.5rem; --space-2: 1rem; --space-3: 1.5rem;
  --space-4: 2.5rem; --space-5: 4rem; --space-6: 6rem;
  --ink: #14110f; --muted: #5c5650; --line: #e6e1da; --bg: #fbfaf7;
  --accent: #1d4ed8;
}
.prose { max-width: 68ch; line-height: 1.65; color: var(--ink); }
.section { padding-block: var(--space-6); border-top: 1px solid var(--line); }
```

## Component design

- **Buttons**: solid or outline; one clear primary, quiet secondary. Generous padding.
- **Inputs**: clean fields with clear labels; focus via border/ring, not heavy shadow.
- **Cards**: minimal or none — prefer spacing over boxes. If used, faint border, no shadow.
- **States**: hover = subtle background/underline; focus = visible ring; disabled = muted but legible.

## Interaction & states

- Feedback is subtle but present: underlines, opacity, gentle background shifts.
- Never remove focus indication; quiet design still needs clear focus.
- Keep transitions short and calm.

## Motion principles

- Minimal, functional motion: small fades and position shifts.
- Avoid decorative animation; motion should clarify, not perform.
- Honor `prefers-reduced-motion`.

## Responsive considerations

- Fluid type with `clamp()`; preserve measure and rhythm as columns narrow.
- Reduce large section spacing on mobile proportionally, not to zero.
- Keep a single, readable column on small screens; do not fragment content.

## Accessibility considerations

- Quiet palettes commonly fail contrast; verify muted text and placeholders.
- Maintain clear focus rings even on flat surfaces.
- Preserve semantic structure and heading order for screen readers.
- Do not rely on whitespace alone to convey grouping to assistive tech; use landmarks/headings.

## Implementation guidance

- Define a spacing scale and type scale first; consistency *is* the design.
- Build with a small token set; resist adding one-off styles.
- Use whitespace and type weight for hierarchy; avoid inventing new colors.
- Ensure completeness: every required section and state exists, just calm.

## Common mistakes

- Minimalism used to hide missing content or states.
- Low-contrast grey-on-grey text.
- Inconsistent spacing that makes "calm" look broken.
- One font size everywhere ("minimal" ≠ no hierarchy).
- Decorative minimality that hurts findability (over-hidden navigation).

## Checklist

- [ ] Whitespace is intentional and consistent.
- [ ] Type hierarchy is clear without decoration.
- [ ] Muted text still meets contrast.
- [ ] All required content and states are present.
- [ ] Focus and wayfinding remain obvious.

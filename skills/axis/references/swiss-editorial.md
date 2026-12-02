# Swiss / Editorial — Grid-Driven Typographic Design

> The grid is the idea: strong typographic hierarchy, precise alignment, and editorial composition with confident asymmetry.

## When to use

- Editorial and magazine sites, brand storytelling, and long-form content.
- Portfolios and studio sites where identity and composition lead.
- Documentation hubs and knowledge bases that benefit from rigorous structure.
- Marketing sites that want a designed, trustworthy, type-led feel.

Avoid for dense real-time operational consoles where Swiss calm would waste space.

## Design philosophy

Swiss/editorial design trusts the grid and typography. Content is organized by a rigorous underlying structure, then composed with editorial intent — asymmetric balance, clear hierarchy, and deliberate whitespace. Restraint and precision produce authority.

## Visual characteristics

- Visible or clearly implied multi-column grid.
- Strong typographic hierarchy and confident headline treatment.
- Asymmetric but balanced composition (not centered-everything).
- Precise alignment across columns and baselines.
- Minimal ornament; rules, large images, and type do the work.

## Typography

- A characterful display/heading face paired with a refined text face (or one versatile family across weights).
- Dramatic scale contrast: large editorial headlines vs. comfortable body.
- Strong baseline rhythm; consistent vertical spacing between blocks.
- Headlines may be tight-tracked and large; body stays readable with generous leading.

## Color strategy

- Often near-monochrome (ink, paper, warm neutrals) with one editorial accent.
- Color directs attention sparingly (links, captions, key rules).
- High text contrast; images carry visual richness.
- Ensure accents and captions meet contrast.

## Layout principles

- Start from a real column grid (e.g., 12 columns) and align everything to it.
- Use asymmetry with intent: an offset headline, a wide image against a narrow text column.
- Establish a consistent vertical rhythm and section rules.
- Compose spreads/pages as editorial layouts, not stacks of equal cards.

## Surfaces & materials

- Paper-like calm: flat backgrounds, careful use of imagery, fine rules.
- Depth is editorial, not literal — overlap and scale, not shadows.
- Consistent image treatment (aspect ratios, cropping, captions).

```css
.grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px; }
.headline { grid-column: 1 / span 8; font-size: clamp(2.5rem, 5vw, 5rem); line-height: 1.02; letter-spacing: -0.02em; }
.lede { grid-column: 2 / span 5; margin-top: 1.5rem; font-size: 1.25rem; line-height: 1.5; }
.figure--wide { grid-column: 1 / -1; }
@media (max-width: 720px) { .grid { grid-template-columns: 1fr; } .headline, .lede { grid-column: 1; } }
```

## Component design

- **Navigation**: understated, aligned to the grid; clear current-section indication.
- **Article blocks**: consistent measure, caption styling, figure rules.
- **Cards (if used)**: minimal, typography-led; avoid generic equal card grids.
- **States**: links with clear hover/focus; buttons restrained but unambiguous.

## Interaction & states

- Quiet interactions: underline/opacity on links, subtle image zoom on hover (optional).
- Focus states must be clearly visible on text-heavy layouts.
- Avoid gratuitous hover effects that break editorial calm.

## Motion principles

- Subtle reveals and image transitions; motion supports reading, not spectacle.
- Respect `prefers-reduced-motion`; provide static defaults.

## Responsive considerations

- Collapse the grid gracefully: 12 → 8 → 4 → 1 column with preserved hierarchy.
- Scale display type with `clamp()`; keep headline measure controlled.
- Reorder editorial asymmetry into a clean single column on mobile without losing emphasis.

## Accessibility considerations

- Preserve semantic headings and landmarks across the grid.
- Ensure large headlines and captions meet contrast; thin weights can fail.
- Keep reading order logical even when visually asymmetric (DOM order = reading order).
- Provide descriptive alt text and captions for editorial imagery.

## Implementation guidance

- Define the column grid and vertical rhythm tokens first.
- Use CSS Grid with explicit column spans; let content map to the grid.
- Keep typographic scale and spacing consistent across pages (a design system for editorial).
- Test reading measure and rhythm at each breakpoint.

## Common mistakes

- Grid claimed but not actually followed (misaligned elements).
- Centered-everything that flattens editorial character.
- Too many type styles fighting for hierarchy.
- Oversized headlines that overflow or lose measure on mobile.
- Asymmetry that breaks reading order for assistive tech.

## Checklist

- [ ] A real grid governs alignment and spacing.
- [ ] Type hierarchy is strong and consistent.
- [ ] Asymmetry is intentional and readable.
- [ ] Reading order matches visual order.
- [ ] Layout collapses cleanly at each breakpoint.

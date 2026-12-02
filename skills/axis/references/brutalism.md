# Brutalism — Raw, Bold, Structural Interfaces

> Loud typography, exposed structure, high contrast, and intentional asymmetry — usable confrontation, not chaos.

## When to use

- Developer platforms, indie tools, and products with a confident, anti-corporate voice.
- Content-forward sites and portfolios that want to stand apart.
- Experimental or community-driven brands where raw structure is the identity.
- Editorial/marketing surfaces that benefit from a strong, unapologetic point of view.

Avoid brutalist chaos for safety-critical, high-density operational interfaces where scanability must dominate.

## Design philosophy

Brutalism exposes the bones of the interface: heavy type, hard borders, raw grids, and unsoftened edges. It is *intentional*, not sloppy. The difficulty is control — brutalism that is merely chaotic becomes inaccessible. Every bold choice must still serve hierarchy and readability.

## Visual characteristics

- Oversized, heavy display type as a primary visual element.
- Hard-edged borders, thick strokes, visible frames.
- High-contrast black/white with a small, punchy accent palette.
- Intentional asymmetry and off-grid placement.
- Minimal soft shadows and radii; structure is literal.

## Typography

- Big, characterful display type (grotesque, condensed, or a distinctive face) for headlines.
- A dependable, readable body face; do not make body copy brutalist-hard to read.
- Strong size contrast between display and body; use uppercase and tight tracking deliberately.
- Keep line lengths readable even in editorial, asymmetric layouts.

## Color strategy

- High-contrast base (near-black on off-white, or inverted).
- One or two loud accents (signal red, electric yellow, hot pink) used for emphasis and actions.
- Avoid muddy mid-tones; brutalism wants clear value jumps.
- Ensure accent-on-base and base-on-accent combinations pass contrast.

## Layout principles

- Exposed grids: content blocks align to a visible or implied structure.
- Deliberate asymmetry: offset hero type, uneven columns, rotated labels.
- Use whitespace as a compositional block, not just padding.
- Navigation can be unconventional but must remain discoverable and operable.

## Surfaces & materials

- Mostly flat; depth comes from borders and overlapping blocks, not blur.
- Thick borders double as separators; hard shadows (offset, no blur) can add weight.
- Paper-like or raw backgrounds are acceptable if contrast still holds.

```css
.brutal-card {
  background: #f4f1e8;
  border: 3px solid #111;
  box-shadow: 8px 8px 0 #111; /* hard, unblurred shadow */
  border-radius: 0;
  padding: 1.5rem;
}
.brutal-btn {
  background: #ffde00;
  color: #111;
  border: 3px solid #111;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
.brutal-btn:active { transform: translate(4px, 4px); box-shadow: none; }
```

## Component design

- **Buttons**: hard borders, strong fill, obvious pressed shift (offset + shadow removal).
- **Cards**: framed blocks; avoid soft rounding that dilutes the language.
- **Tables/lists**: heavy header rules; dense but scannable.
- **States**: hover = accent invert or shadow; focus = thick visible outline; disabled = reduced contrast but still legible.

## Interaction & states

- Interactions can be punchy and immediate (snap transitions, offset presses).
- Keep feedback unmistakable; brutalism tolerates bold state changes.
- Do not sacrifice affordance: unconventional controls must still look operable.

## Motion principles

- Prefer abrupt, purposeful transitions over fluid ones.
- A single marquee or large type move is enough; do not animate everything.
- Respect `prefers-reduced-motion`; provide static equivalents.

## Responsive considerations

- Scale display type fluidly with `clamp()`; brutalism can overflow if type is fixed-huge.
- Reflow asymmetric multi-column layouts into a strong single column on mobile.
- Keep touch targets large; heavy borders help tap accuracy.

## Accessibility considerations

- High contrast is the strength of brutalism — use it, but verify ratios.
- Loud color accents often fail contrast; pair bright fills with dark text or borders.
- Preserve keyboard focus with thick, high-contrast outlines.
- Ensure unconventional navigation keeps logical DOM/tab order.
- Avoid pure decoration that read as content to screen readers (`aria-hidden`).

## Implementation guidance

- Set a strong type scale and a small accent set before adding "attitude."
- Use CSS for hard shadows and borders; avoid image-based frames.
- Make asymmetry programmatic and consistent, not random per element.
- Test the busiest page at mobile width early; brutalism breaks first there.

## Common mistakes

- Chaos mistaken for brutalism: everything loud, no hierarchy.
- Low-contrast neon accents on black that nobody can read.
- Novelty navigation no one can find.
- Fixed oversized type that overflows on small screens.
- Soft modern shadows/radii leaking in and muddying the language.

## Checklist

- [ ] Bold type serves hierarchy, not noise.
- [ ] Contrast passes on every accent combination.
- [ ] Asymmetry is intentional and consistent.
- [ ] Navigation is unconventional but discoverable.
- [ ] Layout survives mobile without overflow.

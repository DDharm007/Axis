# Glassmorphism — Translucent, Layered Surfaces

> Frosted panels floating over a defined background: depth through blur and translucency, while text stays crisp.

## When to use

- Modern analytics and SaaS where a layered, premium feel aids focus on key panels.
- Media/creative tools with a colored canvas behind floating controls.
- Products with a strong branded background (gradient, imagery, illustration) that glass can reveal.
- Overlays: command palettes, HUDs, floating toolbars, sheets.

Avoid glass for dense data tables, long-form reading, or anywhere the background would constantly fight readability.

## Design philosophy

Glass works only when it communicates *layering*: a panel is a distinct, elevated plane over content it partially reveals. Blur is a tool for separation and focus, not a global filter. The discipline is contrast: the more translucent and blurred a surface, the more the text must be isolated and high-contrast.

## Visual characteristics

- Semi-transparent fills with background blur (`backdrop-filter`).
- Thin, bright hairline borders that catch an implied edge light.
- Soft, large, low-opacity shadows to lift panels off the background.
- A clear background with enough color/structure to make transparency meaningful.
- Deliberate layering: page background → content → floating glass planes.

## Typography

- High-contrast text on glass; near-white on dark glass, near-black on light glass.
- Avoid pure thin weights over busy backgrounds; use medium weight for legibility.
- Keep body text on the most opaque region; reserve the most transparent areas for less critical content.
- Labels and metadata need a solid-enough backing or increased opacity to stay ≥ 4.5:1.

## Color strategy

- Glass takes color from the background plus a tint overlay; choose a consistent tint (cool blue-grey, warm neutral, or brand hue).
- Use one accent color for interactive elements; glass neutrals carry structure.
- Background gradients should be intentional and product-branded — not default purple.
- Ensure borders and text maintain contrast regardless of what passes beneath.

## Layout principles

- Establish a rich, restrained background first; glass panels depend on it.
- Use large radii and generous padding so panels read as calm planes.
- Limit glass to a few focal surfaces; regular content uses solid surfaces.
- Floating layers need clear z-order: navigation/toolbars above content above background.

## Surfaces & materials

```css
.glass {
  background: rgba(20, 24, 32, 0.55);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 18px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
}

/* Fallback where backdrop-filter is unavailable */
@supports not (backdrop-filter: blur(1px)) {
  .glass { background: rgba(20, 24, 32, 0.92); }
}
```

## Component design

- **Cards/panels**: glass reserved for focal panels; supporting content on solid surfaces.
- **Nav/toolbars**: glass works well floating above scrollable content; ensure sticky bars keep contrast.
- **Inputs**: solid or higher-opacity fill so typed text stays legible.
- **Dialogs/sheets**: a raised glass plane over a dimmed background; keep the scrim strong.
- **States**: hover = subtle border brighten; focus = clear ring with sufficient contrast over any background.

## Interaction & states

- Motion should reinforce the "floating plane" idea: fade + slight scale on entrance.
- Keep transitions short; heavy blur animations are expensive.
- Interactive glass elements need obvious focus rings independent of background.

## Motion principles

- Entrance: opacity + 2–4% scale, ~150–220ms.
- Avoid animating `backdrop-filter` blur radius continuously; animate opacity/transform instead.
- Respect `prefers-reduced-motion`: remove scale/slide, keep simple fades.

## Responsive considerations

- Reduce blur radius on mobile for performance; increase surface opacity instead.
- Collapse multiple glass panels into solid sheets on small screens to protect reading.
- Ensure sticky glass headers do not obscure content or trap focus.

## Accessibility considerations

- The most common glass failure is low contrast. Raise opacity or add a scrim behind text.
- Provide an opaque fallback (see `@supports`) for browsers/GPUs without blur.
- Blur can cause discomfort; honor reduced-motion and reduced-transparency preferences where available.
- Never rely on blur alone to separate text from background.

## Implementation guidance

- Define glass tokens (fill alpha, blur radius, border alpha, shadow) centrally.
- Always pair `backdrop-filter` with `-webkit-` prefix and an opaque fallback.
- Test over the busiest region of the background, not the calmest.
- Keep the number of stacked glass layers low; multiple blurred layers compound cost and muddiness.

## Common mistakes

- Glass everywhere, so nothing reads as elevated.
- Text directly on low-opacity glass over a busy background.
- Default purple gradient as the only "design."
- Ignoring `backdrop-filter` support/performance on mobile.
- Blur animation causing jank.

## Checklist

- [ ] Background is intentional and makes transparency meaningful.
- [ ] Text meets contrast over the worst-case background region.
- [ ] Glass limited to focal/floating surfaces.
- [ ] Opaque fallback provided.
- [ ] Reduced-motion and mobile performance handled.

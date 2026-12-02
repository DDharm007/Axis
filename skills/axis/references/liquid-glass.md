# Liquid Glass — Fluid, Optically Layered Surfaces

> Glass that behaves like a responsive material: fluid translucency, layered light, and subtle refraction — implemented with honest, browser-real effects.

## When to use

- Creative applications and media tools where surfaces should feel alive and premium.
- Consumer products seeking an Apple-adjacent, high-polish translucent identity.
- Immersive dashboards with vivid, art-directed backgrounds.
- Controls that float over content: tool palettes, mini-players, HUDs.

Liquid Glass is a distinct direction, not "glassmorphism with more blur." Use it where motion and material behavior are part of the experience — and only when performance and accessibility budgets allow.

## Design philosophy

Liquid Glass treats surfaces as *material with optical behavior*: they respond to light, subtly bend what is behind them, and deform fluidly under interaction. The goal is tactile translucency, not literal simulation. Be honest: if you implement blur + highlight rather than true refraction, never claim optical refraction.

## Visual characteristics

- Layered translucency: multiple stacked planes of varying opacity.
- Edge highlights and inner glow implying a lit, glassy rim.
- Gentle specular gradients that shift with position or interaction.
- Subtle "liquid" deformation on interaction (squash/settle), used with restraint.
- Background-aware tinting: surfaces pick up color from what they float over.

## Typography

- High-contrast, slightly heavier weights to survive translucency.
- Keep critical text on the most opaque zone of the surface.
- Use tabular numerals for readouts; avoid thin display weights over busy backgrounds.
- Reserve the most transparent surfaces for iconography and secondary chrome.

## Color strategy

- Neutral glass base plus a tint that samples the brand/background.
- One vivid accent for primary action; everything else is light/neutral.
- Specular highlights are near-white at low opacity; inner shadows are cool, desaturated.
- Avoid rainbow refractions that read as children's stickers.

## Layout principles

- Design the background scene as deliberately as the glass; depth needs a stage.
- Float controls at the edges; let content breathe beneath.
- Maintain a clear vertical hierarchy of planes (background → content → chrome → transient).
- Use generous radii and soft spacing so glass reads as molded, not cut.

## Surfaces & materials

Simulate optical layering with gradients, blur, and inset highlights. True refraction needs SVG displacement maps or shaders — only use them as a progressive enhancement.

```css
.liquid {
  position: relative;
  background:
    linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.04)),
    rgba(30, 34, 44, 0.42);
  backdrop-filter: blur(22px) saturate(160%);
  -webkit-backdrop-filter: blur(22px) saturate(160%);
  border-radius: 24px;
  border: 1px solid rgba(255,255,255,0.22);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.35),   /* top specular rim */
    inset 0 -8px 18px rgba(0,0,0,0.25),      /* inner depth */
    0 24px 48px rgba(0,0,0,0.38);
  transition: transform 220ms cubic-bezier(.2,.8,.2,1);
}
.liquid:active { transform: scale(0.985); } /* fluid press */
```

## Component design

- **Primary controls**: glassy with a specular top rim and a fluid press response.
- **Floating panels**: layered translucency; inner content on a slightly more opaque sub-surface.
- **Sliders/toggles**: track can be translucent, but the thumb and value must stay opaque and legible.
- **States**: hover = rim brightens; focus = crisp ring outside the glass; disabled = flatten opacity, drop specular.

## Interaction & states

- Interaction should feel fluid: short squash/settle presses, gentle rim light response.
- Keep deformation subtle; excessive wobble undercuts premium perception.
- Provide an opaque fallback surface if blur is unavailable; behavior must not depend on the effect.

## Motion principles

- Prefer transform/opacity animation; avoid continuously animating blur (expensive).
- Easing should feel viscous but controlled (no rubber-band overshoot on precise controls).
- Honor `prefers-reduced-motion`: replace deformation with instant state changes.

## Responsive considerations

- Lower blur radius and raise opacity on mobile to protect frame rate and readability.
- Collapse multiple floating planes into fewer solid-surface sheets on small screens.
- Keep controls reachable; floating chrome must not cover primary content on short viewports.

## Accessibility considerations

- Translucency is the primary readability risk: guarantee ≥ 4.5:1 for body text over the worst background.
- Provide a reduced-transparency path that swaps glass for solid surfaces.
- Respect reduced-motion for fluid deformation.
- Do not encode meaning only in refraction/specular cues.

## Implementation guidance

- Implement in tiers: (1) opaque fallback, (2) blur + tints (widely supported), (3) optional SVG/WebGL refraction for capable environments.
- Centralize liquid tokens: tint, blur, rim alpha, inner depth, shadow.
- Profile on low-end devices; multiple large `backdrop-filter` surfaces are costly.
- Be truthful in documentation and UI copy: call it "frosted/translucent," not "true optical refraction," unless you actually implement it.

## Common mistakes

- Claiming real refraction while only applying blur.
- Stacking so many translucent layers that text and hierarchy collapse.
- Rainbow/iridescent effects that fight the brand.
- Animating blur radius for a "liquid" feel and tanking performance.
- No opaque fallback or reduced-transparency support.

## Checklist

- [ ] Layered translucency creates readable depth.
- [ ] Text meets contrast over the worst-case background.
- [ ] Fluid press states are subtle and performant.
- [ ] Opaque and reduced-transparency fallbacks exist.
- [ ] No false claims about optical refraction.

# Skeuomorphism — Tactile, Physical Interfaces

> Interfaces that feel like real hardware: believable materials, directional light, and controls you want to press.

## When to use

- Audio production software (EQ racks, samplers, mixers, effect units).
- Digital instruments and synth interfaces.
- Creative applications with a "studio gear" identity.
- Device control panels, simulators, and retrofit hardware UIs.
- Products where familiarity with physical controls reduces learning cost.

Avoid for dense data tables, large dashboards with many unrelated widgets, or clearly flat/editorial brands.

## Design philosophy

Reproduce the *behavior* of physical objects so recognition replaces instruction. A knob should look like it turns; a toggle should look like it clicks. Depth, light, and material are functional signals for affordance and state — not decoration. Restraint is what separates skeuomorphism from kitsch.

## Visual characteristics

- Raised, inset, and bevelled surfaces; clearly readable depth.
- A single consistent light source (usually top-left) casting paired highlight/shadow.
- Material-specific texture used sparingly and at low contrast.
- Visible but subtle seams, screws, grooves, and panel divisions that communicate structure.
- Pressed/engaged states that visibly "sink" into the surface.

## Typography

- Crisp, legible technical type; often a neutral sans for labels and a condensed face for panel legends.
- Small uppercase labels with moderate tracking for hardware markings.
- Numeric displays may use a dedicated LCD/seven-segment or mono face — but keep body text readable.
- Never let texture reduce text contrast; labels sit on clean patches, not busy material.

## Color strategy

- Material-led palette: brushed metal greys, warm plastic cream, dark charcoal, wood/vinyl accents.
- A small set of functional accent colors (record red, power green, signal amber) used with intent.
- Highlights are lighter tints of the surface; shadows are darker, desaturated tones — not pure black.
- Keep semantic colors consistent with their physical meaning (red = destructive/armed).

## Layout principles

- Compose like equipment: grouped modules with clear bays, not free-floating cards.
- Align controls to an implied grid of panel sections; give each module breathing room.
- Prioritize the primary control surface; secondary controls sit in racks, trays, or drawers.
- Depth ordering is meaningful: base chassis → modules → controls → indicators.

## Surfaces & materials

Build depth from layered CSS rather than images. Use inset shadows for recesses, outer shadows for raised parts, and thin inner highlights to imply edge lighting.

```css
.panel {
  background: linear-gradient(180deg, #3a3f45 0%, #2b2f34 100%);
  border: 1px solid #14171a;
  border-radius: 10px;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.12), /* top edge light */
    inset 0 -2px 4px rgba(0,0,0,0.5),      /* bottom-recess shadow */
    0 12px 24px rgba(0,0,0,0.45);          /* cast shadow */
}

.knob {
  background: radial-gradient(circle at 35% 30%, #6b7178, #2a2e33 70%);
  box-shadow:
    0 2px 3px rgba(0,0,0,0.6),
    inset 0 1px 1px rgba(255,255,255,0.25);
}
```

## Component design

- **Buttons**: raised, with a pressed state that reduces shadow and shifts 1–2px down.
- **Knobs/sliders**: show value through rotation/fill and a physical grip; snap to steps when appropriate.
- **Toggles/switches**: clearly read as on/off via lever position, color, and light.
- **Displays**: recessed screens with a subtle inner shadow and a faint glass tint.
- **States**: hover = subtle lift/highlight; active = pressed; disabled = flat, desaturated, non-interactive, no cast shadow.

## Interaction & states

- Press feedback must be immediate and physical (translation + shadow collapse).
- Toggle/mute/solo must show unmistakable engaged states (light + geometry, not color alone).
- Drag interactions (knobs, faders) should track pointer distance with sensible increments and support fine adjustment (e.g., with a modifier key).

## Motion principles

- Motion should mimic mechanics: short, eased, physical — not floaty.
- Rotate knobs and slide faders with spring-like easing; avoid bouncy overshoot on precision controls.
- Indicator lamps may fade/pulse subtly; never strobe.

## Responsive considerations

- Reflow a horizontal rack into vertically stacked modules on narrow screens.
- Keep touch targets for knobs/faders large (≥ 44px) and reduce simultaneous control density.
- Replace hover-only affordances with tap states; ensure value readouts remain visible.

## Accessibility considerations

- Texture and gradients must never drop label contrast below WCAG AA.
- Do not encode state with color/position alone; pair with text or icon (e.g., "ON").
- Provide keyboard control for sliders/knobs (arrow keys) and visible focus rings.
- Respect `prefers-reduced-motion` by disabling mechanical animation.

## Implementation guidance

- Centralize material tokens (surface gradient, inset shadow, cast shadow, highlight) so every module shares one light model.
- Use `box-shadow` and gradients; avoid photographic textures that bloat payload and break on resize.
- Keep the light source consistent: if top-left lights the chassis, it lights every raised control.
- Test pressed states at 1x zoom; sub-pixel shadow collapse can look flat.

## Common mistakes

- Overly glossy plastic and rainbow gradients that read as 2008 kitsch.
- Shadows from multiple inconsistent light directions.
- Texture dense enough to hurt text legibility.
- Decorative screws/textures with no structural meaning.
- Every element raised — if everything is elevated, nothing reads as elevated.

## Checklist

- [ ] One consistent light source across all controls.
- [ ] Pressed/engaged states are visually unmistakable.
- [ ] Labels meet contrast targets on their material.
- [ ] Depth communicates structure, not decoration.
- [ ] Touch targets and keyboard control provided.

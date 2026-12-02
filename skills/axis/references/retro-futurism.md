# Retro-Futurism — Coherent Period-Inspired Futurism

> A believable "future from the past": period typography and technical motifs, restrained futuristic detail, and a disciplined palette — not random neon.

## When to use

- Tech-forward brands with a deliberate period motif (80s/90s computing, space-age, cassette-future).
- Games, experimental marketing pages, and creative tools that sell an atmosphere.
- Products whose community identity embraces retro-tech culture.
- Landing/experiential surfaces more than dense operational tooling.

Avoid retro-futurism where it would undermine trust in a serious enterprise workflow, and avoid "neon soup" entirely.

## Design philosophy

Retro-futurism is world-building. Pick a specific era and technology aesthetic, then commit to it consistently. The futurism is *designed*, not applied as glow. Coherence — in type, palette, motifs, and motion — is what makes it believable rather than kitsch.

## Visual characteristics

- Period-accurate typography and technical motifs (CRT, mainframe, arcade, space-age panels).
- Grid, scanline, or blueprint textures used with restraint.
- Chunky interface elements and technical readouts.
- A tight, deliberate palette rather than random neon.
- Coherent iconography and badges tied to the era.

## Typography

- Choose period-rooted faces: geometric/console/mono for headings, or a purposeful display face.
- Mono faces for technical readouts; keep functional body text readable.
- Use uppercase and tracking intentionally for "terminal" flavor, but not for long body copy.
- Avoid mixing multiple era styles; pick one and stay consistent.

## Color strategy

- A disciplined retro palette: phosphor green, amber CRT, cyan/magenta accents, deep space navy, warm beige terminal.
- One or two "energy" accents; the rest is a controlled neutral/background ladder.
- Gradients may evoke CRT/space, but keep them purposeful.
- Contrast must hold despite the atmosphere.

## Layout principles

- Structured, technical composition: panels, readouts, framed modules.
- Consistent framing and alignment; retro doesn't mean messy.
- Hierarchy via technical labels and value emphasis.
- Keep navigation legible even when stylized.

## Surfaces & materials

- CRT/space motif via subtle scanlines, vignettes, and frame borders — always at low intensity.
- Panels feel like instrument housings; depth restrained.
- Avoid blur-heavy modern glass; this era is crisp and framed.

```css
:root { --bg:#07120f; --panel:#0c1a16; --phos:#39ff14; --amber:#ffb000; --ink:#c8f7e0; }
.crt { background:
    repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 1px, transparent 1px 3px),
    var(--panel);
  border: 1px solid var(--phos); color: var(--ink); }
.readout { font-family: ui-monospace, monospace; color: var(--phos);
  text-shadow: 0 0 6px rgba(57,255,20,0.45); }
@media (prefers-reduced-motion: reduce) { .readout { text-shadow: none; } }
```

## Component design

- **Readouts/panels**: framed, monospaced values, clear labels.
- **Buttons**: chunky, with period-appropriate pressed states; consistent border/shadow language.
- **Indicators**: lamps/segments keyed to the palette; coherent, not rainbow.
- **States**: hover/focus/disabled must remain obvious despite the styling.

## Interaction & states

- Feedback can be tactile/arcade-like but must stay responsive and clear.
- Avoid excessive flicker/glitch on interactive elements — it harms usability and accessibility.
- Provide clear focus states styled to match the era.

## Motion principles

- Optional atmospheric motion (subtle scanline drift, blink on a status lamp) used sparingly.
- Respect `prefers-reduced-motion`: disable scanlines/glitch/flicker.
- Motion should support atmosphere, not distract from tasks.

## Responsive considerations

- Scale type with `clamp()`; period display faces can overflow when fixed-size.
- Simplify textures/effects on mobile for performance and legibility.
- Keep touch targets and controls usable; stylization must not shrink hit areas.

## Accessibility considerations

- Retro palettes (green-on-black, neon-on-dark) frequently fail contrast — measure and fix.
- Avoid rapid flashing/blinking (seizure and vestibular risk); if used, gate behind reduced-motion and keep subtle.
- Maintain readable body text; period styling is for accents, not paragraphs.
- Keep focus indicators high-contrast and visible.

## Implementation guidance

- Choose the era and motif first; document the palette and type deliberately.
- Keep textures as low-opacity overlays so text stays crisp.
- Centralize effect tokens (scanline opacity, glow strength) for consistency and easy reduction.
- Test contrast of every "energy" accent against its background.

## Common mistakes

- Random neon effects substituted for a coherent design system.
- Mixing unrelated eras (80s arcade + 90s web + space-age) incoherently.
- Glow/text-shadow that destroys text legibility.
- Flicker/glitch that harms accessibility.
- Period styling applied to dense functional text.

## Checklist

- [ ] A single era/motif is chosen and applied consistently.
- [ ] Palette and type feel deliberate, not random neon.
- [ ] Glow/texture never reduces text contrast.
- [ ] Motion/flashing is gated and reduced-motion-safe.
- [ ] Controls remain usable and focusable.

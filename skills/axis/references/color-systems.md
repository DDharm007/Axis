# Color & Material Systems — Cohesive, Meaningful, Accessible

> Color is structure and meaning, not decoration. Build a system, not a mood board.

## Purpose

Define a color system that expresses the product's identity, separates surfaces and states, and stays accessible across themes.

## Build a Token Hierarchy

Define roles, not raw hexes scattered through code:

- **Background** — page canvas.
- **Surface** — default panel/card.
- **Elevated surface** — raised/modal layers.
- **Overlay/scrim** — dimming behind modals.
- **Border / divider** — structure and separation.
- **Text** — primary, secondary, muted, inverse.
- **Accent/Primary** — brand and primary action.
- **Interactive states** — hover, active/pressed, focus, selected, disabled.
- **Semantic** — success, warning, danger, info.

```css
:root {
  --bg: #fbfaf7; --surface: #ffffff; --surface-2: #f3f1ec; --overlay: rgba(0,0,0,.45);
  --border: #e4e0d8; --text: #17140f; --text-2: #57514a; --muted: #8a847a;
  --accent: #1d4ed8; --accent-hover: #1e40af; --on-accent: #ffffff;
  --success: #15803d; --warning: #b45309; --danger: #b91c1c; --info: #0369a1;
}
[data-theme="dark"] {
  --bg: #0e1116; --surface: #151a21; --surface-2: #1c232c;
  --border: #232a33; --text: #e6edf3; --text-2: #b3bdc9; --muted: #8b97a5;
  --accent: #60a5fa; --on-accent: #06121f;
}
```

## Separation of Surface Tiers

Distinguish these consistently — a common source of muddy UI:

- **Background** (canvas) vs **Surface** (cards/panels) vs **Elevated** (modals/popovers) with a deliberate value/step between each.
- **Borders** should be visible but quiet; use them for structure, not decoration.
- **Overlays** dim the layer beneath; never reuse the surface color as a scrim.

## Palette Construction

- Choose **one primary/brand** color and a coherent **accent** (may be the same).
- Build a neutral ladder (5–7 steps) for surfaces, borders, and text.
- Use **semantic colors** with fixed meaning; keep them consistent everywhere.
- Limit the number of hues; extra colors should each carry meaning (e.g., data series).

Avoid defaulting to purple gradients for every SaaS product; pick a palette that fits the product's identity.

## Contrast and Accessibility

- Text ≥ 4.5:1 (≥ 3:1 for large text); UI components/borders that convey state ≥ 3:1.
- Never encode meaning by color alone — pair with text/icon/pattern.
- Verify on every surface (surface, elevated, overlay) and both themes.
- Test the *muted* and *disabled* tokens specifically; they fail most often.

## Theming

- Design light and dark from shared roles; do not invert blindly.
- Provide a high-contrast path where needed (strong text, clear focus, stronger borders).
- Keep accent contrast intact across themes (adjust hue/lightness, keep `--on-accent` correct).
- Persist theme choice; respect `prefers-color-scheme` as the default.

## Data Visualization Color

- Use a distinguishable, color-blind-safe categorical set; ensure legend contrast.
- Reserve semantic red/green for meaning; avoid them as arbitrary series colors.
- Keep backgrounds for charts neutral so data reads clearly.

## Material Interaction (Color in Context)

- Hover/active/focus/selected/disabled are **distinct** computed states, each with its own token.
- Elevation is conveyed by surface tier + subtle shadow/border, not by tinting everything.
- Disabled elements reduce contrast but must remain legible (do not vanish).

## Anti-Patterns

- Purple-gradient-everything with no rationale.
- Random colors per component; inconsistent accent shades.
- Low-contrast muted text and placeholder-only labels.
- Status conveyed by hue alone.
- Inverting themes without checking contrast or `on-accent` correctness.

## Checklist

- [ ] Tokens defined by role; components consume tokens only.
- [ ] Surface/background/elevated/overlay tiers are visually distinct.
- [ ] Text and state contrast verified in every theme.
- [ ] Semantic colors used consistently and not as decoration.
- [ ] Meaning never depends on color alone.
- [ ] Light/dark both pass contrast.

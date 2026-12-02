# Typography — Hierarchy, Voice, and Data Legibility

> Typography is the product's voice and its primary hierarchy tool. Choose deliberately,
> set one scale, and keep it readable at every viewport.

## Purpose

Define how type is selected, paired, scaled, and audited so an interface reads as
designed rather than defaulted. Typography carries brand, hierarchy, and legibility —
usually more than color or imagery.

## Roles and families

Use the fewest roles that give a real hierarchy:

- **Display** — headlines, editorial statements, hero numerals.
- **Heading** — section and page titles (H1–H3).
- **Body** — paragraphs and primary reading.
- **UI** — labels, buttons, navigation, dense controls.
- **Mono** — code, IDs, timestamps, hashes, tabular data.
- **Micro-label** — uppercase tracked labels (use sparingly, never for long strings).

A single versatile family can cover several roles via weights; display + text is a safe
pairing. Add a mono only when there is technical or numeric content to justify it. Max
**2 families + 1 mono**, and every family must have a job.

## Category display strategy

The design language chooses the *mood*; the category chooses *what type must do*.

| Product category | Display strategy | Body/UI strategy | Numeric strategy |
| --- | --- | --- | --- |
| Editorial / magazine | Large, characterful serif or high-contrast display; tight leading; asymmetric scale | Serif or humanist sans, 60–75ch measure | Oldstyle/linen figures in prose; tabular in tables |
| Analytics | Quiet, precise sans display; size contrast via scale, not flourish | Compact UI sans; labels short | **Tabular numerals everywhere**, aligned decimals, consistent units |
| Developer tool | Mono for identifiers/commands; strong sans display | Dense UI sans; code blocks use mono with clear copy affordance | Mono or tabular; status text, not color alone |
| Operations / industrial | Condensed/technical display; uppercase micro-labels | Dense sans at 13–14 px with generous line-height; mono telemetry | Mono tabular; fixed-width columns; units on every value |
| Marketplace / commerce | Warm editorial display for brand; product names in readable sans | Body sans for descriptions; clear price/CTA hierarchy | Price largest in card; currency and decimals consistent |
| Creative tool | Expressive display for identity, restrained UI type | Small, neutral UI labels that recede behind the work | Mono for timecodes/parameters |

If the category is hybrid, pick the primary workflow's strategy and borrow only the
secondary techniques.

## Hierarchy protocol

- Establish a modular scale (e.g., 1.125–1.333) and stick to it; limit to 4–6 levels.
- Keep a strong heading-to-body ratio: AXIS expects **≥ 1.45×**; 1.6–2.2× reads clearly.
- Differentiate with size **and** weight/space/tracking, not with many colors.
- One `h1` per page; headings descend logically. Do not use heading tags for styling or
  styled divs for semantics.
- The primary content and primary action must win the first 3 seconds. If every section
  shouts, nothing is heard.

```css
:root {
  --font-display: "Bahnschrift", "DIN Alternate", sans-serif;
  --font-sans: "Segoe UI", system-ui, -apple-system, sans-serif;
  --font-mono: "Cascadia Mono", ui-monospace, monospace;
  --step--1: clamp(0.75rem, 0.72rem + 0.15vw, 0.82rem);
  --step-0:  clamp(0.95rem, 0.92rem + 0.20vw, 1.05rem);
  --step-1:  clamp(1.15rem, 1.05rem + 0.50vw, 1.35rem);
  --step-2:  clamp(1.40rem, 1.20rem + 1.00vw, 1.75rem);
  --step-3:  clamp(1.75rem, 1.40rem + 1.60vw, 2.30rem);
  --step-4:  clamp(2.20rem, 1.60rem + 2.60vw, 3.40rem);
}
body { font-family: var(--font-sans); font-size: var(--step-0); line-height: 1.55; }
h1 { font-family: var(--font-display); font-size: var(--step-4); line-height: 1.02;
     letter-spacing: -0.02em; }
```

## Line height, measure, tracking

- **Line height**: body 1.5–1.7; display 0.95–1.15; dense UI 1.2–1.4; tables 1.2–1.35.
- **Measure**: body lines ≈ 60–75 characters; never full-width prose on desktop.
- **Tracking**: −0.01 to −0.03em on large display; +0.04 to +0.10em on uppercase
  micro-labels; 0 on body. Never letterspace lowercase body text.
- **Paragraph spacing**: space between blocks, not first-line indents, in UI.

## Data and numeric typography

- Use `font-variant-numeric: tabular-nums` for any column, KPI, timer, or table of values.
- Align decimals and units; keep one precision convention (e.g., 1 decimal for %).
- Use a mono face for IDs, hashes, timestamps, code, and log-like telemetry.
- Pair numbers with a quiet label (label small/secondary, value large/primary) rather than
  two competing sizes.
- Chart labels must be legible at mobile width: fewer labels, not 4 px text. Keep a text
  summary for the chart's takeaway.
- Do not animate numerals in a way that prevents reading the value.

## Mobile type scale

- Body stays **≥ 16 px** (inputs too, to avoid iOS zoom); secondary text ≥ 12 px and only
  for non-essential metadata.
- Display scales down with `clamp()` more aggressively than body; a mobile H1 should not
  consume the first screen. Re-check the H1/body ratio on the mobile cascade.
- Increase line-height slightly on narrow screens (1.55–1.7) for readability.
- Shorten labels instead of shrinking type. Let long strings wrap; never clip headings.

## Preserving existing typography

In an existing project, identify the brand type system first. If intentional, keep it and
work within it (see [existing-project-awareness.md](existing-project-awareness.md)). Do not
introduce web-font downloads without need or consent; prefer installed/system faces with a
deliberate fallback stack.

## Audit procedure (before claiming done)

1. Grep the cascade for `font-family`, `font-size`, `line-height`, `letter-spacing`: every
   value should trace to a role/scale token. Flag one-off sizes.
2. Measure computed H1 and body sizes at 1440 and 390; require ≥ 1.45× at both.
3. Check every text node against its effective background (≥ 4.5:1 body, ≥ 3:1 large);
   flag color-only status.
4. Inspect a long string, a heading with a long word, and a numeric column at 390/320:
   no clipping, wrapping behaves, numerals align.
5. Read the page at 200% zoom: no loss of content or function.
6. Look at the screenshot: is the first thing the eye lands on the intended first thing?

## Avoid

- One family/size everywhere; random heading sizes with no scale.
- Mixing more than 2 families + mono, or using a display face for body copy.
- Poor measure, crushed tracking, or excessive letterspacing on body text.
- Low-contrast labels and 10–11 px essential text.
- ALL-CAPS long strings; decorative type with no informational job.
- Numbers in proportional figures inside tables.

## Checklist

- [ ] Roles are limited, named, and consistent.
- [ ] Category strategy is visible (display/body/numeric decisions are deliberate).
- [ ] H1/body ratio ≥ 1.45× at desktop and mobile.
- [ ] Measure, leading, and tracking are comfortable.
- [ ] Data uses tabular numerals and aligned units.
- [ ] Type remains readable at 390/320 and at 200% zoom.
- [ ] Contrast passes; no clipped or overflowing text.

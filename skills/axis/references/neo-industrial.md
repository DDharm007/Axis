# Neo-Industrial — Technical, Dense, Precision UI

> Operations-grade interfaces: technical typography, structured grids, information-rich layouts, and precise, readable density.

## When to use

- Operations consoles, monitoring dashboards, and observability tools.
- Trading, logistics, industrial control, and infrastructure dashboards.
- Admin panels and internal tools where data throughput matters more than marketing polish.
- Any product where operators need many signals at once, reliably.

Avoid neo-industrial density for consumer onboarding, marketing pages, or low-frequency casual apps.

## Design philosophy

Neo-industrial design respects the operator: every pixel carries signal, but density never becomes noise. Structure, alignment, and typographic discipline make high information throughput scannable. The aesthetic is technical and exact — the interface feels like an instrument panel built with care.

## Visual characteristics

- Dense but ordered layouts on a strict grid.
- Technical details: fine rules, tabular alignment, mono numerals, status indicators.
- Strong value contrast for structure; restrained hue for meaning.
- Precise components with clear zones (labels, values, units, status).
- Subtle industrial texture/pattern allowed if it never reduces legibility.

## Typography

- Two faces: a compact UI sans and a mono/tabular face for numbers and IDs.
- Small, crisp label sizes with consistent tracking; uppercase reserved for section/field labels.
- Tabular numerals for all metrics so columns align.
- Tight but readable line heights for dense rows; never cramp body prose.

## Color strategy

- Dark or light technical base with a strict neutral ladder.
- Semantic status palette used systematically: nominal, warning, critical, info, muted.
- Accents for data series with adequate separation; avoid more hues than meaning.
- Use color plus icon/text for status (never color alone).

## Layout principles

- Structured grid: aligned columns, consistent row heights, predictable zones.
- Multi-region layouts (nav, filters, primary data, detail/inspector) with clear boundaries.
- Prioritize the primary monitoring surface; secondary detail lives in drawers/inspectors.
- Density is consistent; avoid mixing airy marketing sections with packed panels.

## Surfaces & materials

- Flat, technical surfaces with hairline borders and clear panel separation.
- Minimal elevation; depth via borders and zoning, not heavy shadows.
- Consistent radii (often small or zero) to read as precise.

```css
:root {
  --bg: #0e1116; --panel: #151a21; --line: #232a33;
  --ink: #e6edf3; --muted: #8b97a5;
  --ok: #3fb950; --warn: #d29922; --crit: #f85149; --info: #58a6ff;
  --mono: "JetBrains Mono", ui-monospace, monospace;
}
.metric { font-variant-numeric: tabular-nums; font-family: var(--mono); }
.status--crit { color: var(--crit); }
.row { display: grid; grid-template-columns: 2fr 1fr 1fr; align-items: center;
       height: 40px; border-bottom: 1px solid var(--line); }
```

## Component design

- **Tables**: the centerpiece — sticky headers, zebra or rule separation, tabular numbers, sort/filter affordances.
- **Status chips/indicators**: consistent shape/size; icon + text + color.
- **Filters/toolbars**: dense but grouped; clear active-filter visibility.
- **Detail inspectors**: slide-over panels rather than juggling many modals.
- **States**: hover highlights the row; selection is distinct from hover; focus is clearly visible.

## Interaction & states

- Hover/selection/focus must be visually distinct layers (a selected row can also be hovered).
- Actions should offer clear confirmation for destructive/operational changes.
- Keyboard navigation across dense data is essential (row focus, shortcuts, command palette).

## Motion principles

- Minimal, fast motion; updates should not distract from monitoring.
- Use subtle value transitions (e.g., flashes for threshold crossings) with restraint.
- Respect `prefers-reduced-motion`; disable pulses/flashes.

## Responsive considerations

- Do not shrink dense tables into illegibility; transform into stacked key-value rows or scrollable regions with pinned columns.
- Prioritize the most critical metrics on mobile; move detail into drill-downs.
- Keep toolbars collapsible and touch targets adequate.

## Accessibility considerations

- Dense data still needs semantic tables (`<th scope>`) and accessible sort/filter controls.
- Status must not rely on red/green alone; add icon/text.
- Verify contrast of muted metadata and thin rules.
- Provide keyboard access to rows, filters, and inspectors; manage focus in slide-overs.

## Implementation guidance

- Build the grid and tabular-number system first; density depends on alignment.
- Centralize the status palette and a single spacing/row-height scale.
- Use mono/tabular numerals everywhere numbers align in columns.
- Test with realistic data volume — designs that look clean with 3 rows often fail with 300.

## Common mistakes

- Density without structure: unaligned, unscannable walls of data.
- Color-only status encoding.
- Tiny hit targets and cramped rows that are unusable on touch.
- Overusing bright accents until alerts lose meaning.
- Shrinking a wide table onto mobile instead of restructuring.

## Checklist

- [ ] Grid, row heights, and columns align precisely.
- [ ] Numbers use tabular/mono alignment.
- [ ] Status uses color + icon/text, not color alone.
- [ ] Dense data remains keyboard-accessible.
- [ ] Mobile layout restructures rather than shrinks.

# Spacing & Layout — Rhythm, Grid, and Composition

> Layout follows the product's information architecture. Spacing creates rhythm; the grid creates order.

## Purpose

Define a consistent spacing scale and choose a layout archetype that fits the product — rather than defaulting to a sidebar-plus-card-grid for everything.

## Spacing Scale

Use a small, consistent scale (often a 4px or 8px base). Express spacing with tokens, not arbitrary values.

```css
:root {
  --space-0: 0;      --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px;   --space-5: 24px; --space-6: 32px; --space-7: 48px;
  --space-8: 64px;   --space-9: 96px;
}
```

- **Within components**: tight steps (1–4).
- **Between components**: medium steps (4–6).
- **Between sections**: large steps (7–9).
- Keep vertical rhythm consistent; the same relationship should repeat.

## Containers & Measure

- Choose content max-widths deliberately: narrow editorial (~65ch), standard app (~1200–1280px), wide dashboards (full-bleed with gutters).
- Keep readable text measure even inside wide layouts.
- Use consistent gutters and page padding across routes.

## Grid Systems

- Use a column grid appropriate to the layout (e.g., 12-column for flexible app shells; 6/4 for editorial).
- Align major regions to the grid; let content span columns intentionally.
- Consistent gutters make density feel ordered rather than cramped.

## Layout Archetypes — Choose by Product

| Archetype | Fits | Notes |
| --- | --- | --- |
| **Full-width marketing** | Landing/editorial | Hero + sections; generous rhythm |
| **Narrow editorial** | Docs, articles, portfolios | Single measured column, strong type |
| **Multi-column dashboard** | Analytics, monitoring | Grid of regions; dense but aligned |
| **Split-screen** | Compare, chat, editors, auth | Two panes with a clear primary |
| **Canvas-based** | Creative/design tools | Infinite/zooming workspace + floating chrome |
| **Dense operational** | Ops consoles, tables | Multi-region, sticky toolbars, high density |
| **Card-based** | Galleries, feeds, catalogs | Only when many comparable items |
| **Table-driven** | Records, admin | Rows and columns over cards |

Do **not** default to sidebar + card grid for every app; pick the archetype that matches the actual information architecture.

## Navigation Composition

- **Top bar**: global nav, brand, search, account; good for content/marketing.
- **Sidebar**: scalable sections for apps/tools; collapse intentionally on mobile.
- **Tabs**: peer views within one context; keep count modest.
- **Command palette**: power-user access for large apps; complement, don't replace, visible nav.
- Keep navigation hierarchy matched to the IA — do not invent deep nesting without need.

## Region Sizing

- **Header**: consistent height, sticky only when it helps; avoid eating vertical space on short screens.
- **Sidebar**: stable, resizable in tools; remember state.
- **Content region**: the star; protect it from excessive chrome.
- **Detail/inspector**: slide-over or split pane rather than stacking many modals.

## Alignment & Asymmetry

- Align to real edges and baselines; visible misalignment reads as unfinished.
- Intentional asymmetry (offset hero, uneven columns) is fine — but grounded in the grid.
- Group related items with tighter internal spacing and larger external spacing (proximity).

## Responsive Spacing

- Scale spacing down proportionally on small screens; never collapse section rhythm to zero.
- Reflow regions (sidebar → drawer, columns → stack) rather than shrinking.
- Maintain touch-friendly gaps between targets.

## Anti-Patterns

- Arbitrary paddings that vary per component.
- Sidebar + equal card grid for products that need another archetype.
- Inconsistent gutters that make columns drift.
- Overly wide paragraphs on large screens.
- Chrome that crowds out primary content, especially on mobile.

## Checklist

- [ ] A consistent spacing scale is used everywhere.
- [ ] The layout archetype matches the product's IA.
- [ ] Regions align to a deliberate grid with consistent gutters.
- [ ] Reading measure is controlled in wide layouts.
- [ ] Spacing and structure reflow (not shrink) on mobile.
- [ ] Navigation hierarchy reflects the actual content model.

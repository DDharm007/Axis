# Responsive Design — Compose for Three Devices, Not One Shrunk Layout

> Do not shrink a desktop layout to fit a phone. Each viewport gets its own composition,
> navigation model, information priority, and density. A responsive result is designed,
> not scaled.

## Purpose

Teach the host coding agent to design **desktop, tablet, and mobile as three related
compositions** that share one design language. The primary workflow must be complete and
comfortable at every size, including narrow mobile (320 px).

Test viewports: Desktop `1440×1000`, Tablet `768×1024`, Mobile `390×844`, and a narrow
check at `320×640`. Test at intermediate widths too — breakpoints are content-driven,
not device names.

## Mobile-first information priority (do this before layout)

For every route, decide the order in which a user needs the content on a phone:

1. **Job-to-be-done** — the one question/action the route exists for.
2. **Primary signal** — the value, item, or state that answers it.
3. **Primary action** — the single most likely next step (thumb-reachable).
4. **Supporting details** — context, filters, metadata, secondary actions.
5. **Deferred** — anything that can live behind "More", a disclosure, or a detail route.

Then compose top-to-bottom in that order. If the desktop order does not match, reorder
visually **and** in the DOM. Do not hide essential content on mobile — relocate or reflow
it. Decoration that survives only because desktop has room should be dropped.

## Navigation models per viewport

| Viewport | Model | Rules |
| --- | --- | --- |
| Desktop | Persistent top bar or sidebar rail | Full labels, current location marked, one global primary action in a consistent position. |
| Tablet | Compact top bar (+ optional rail) | Labels may shorten; secondary nav may move into an overflow menu; keep the primary action visible. |
| Mobile | Two-tier header: compact bar (brand, search icon or field, menu) + **drawer** or **bottom navigation** | Never squeeze the full desktop nav into one row. Max ~3 top-level destinations inline; overflow goes into a drawer. Drawer opens from an obvious button (`aria-expanded`, focus trap, Escape/backdrop close, current item marked). Bottom bars: 3–5 destinations, labels + icons, safe-area padding. |

- Keep the current route visible at every size.
- The mobile header must not truncate a real control (e.g., a search field clipped to
  "Search worl"). Either give search its own row/icon-opened field or open a full-width
  search sheet.
- Sticky headers must not consume more than ~15% of the mobile viewport.

## Search placement

- Desktop: inline in the header or above the list, with a visible placeholder.
- Tablet: inline if it fits without truncation, otherwise icon → expands to a full row.
- Mobile: full-width field below the header **or** a search icon that opens a full-width
  search sheet. Never a clipped partial field. Show results count and a clear/reset path.

## Layout transformation contract

- **Desktop → tablet**: reduce columns (e.g., 3→2, 4→2), collapse secondary panels into
  disclosures or a single contextual pane, tighten section spacing ~15–25%, keep the
  primary composition intact.
- **Tablet → mobile**: one primary column; sidebars → drawer/sheet; multi-pane → sequential
  route or accordion; filter rails → "Filters" button opening a sheet with an active-count
  badge; KPI bands → 2-up or a compact summary strip, not four stacked cards.
- **Charts**: let them fill width, drop non-essential axis labels/legends on mobile
  (keep a summary or accessible table), keep the question the chart answers obvious.
- **Dialogs**: centered modal → full-width sheet anchored to the bottom or a full-screen
  route, with the primary action and close always reachable; respect safe areas.

## Tables and dense data

Never shrink a wide table into illegibility. Choose deliberately per table:

1. **Scroll region** with a sticky key column and a visible scroll affordance; freeze
   header; cap the scroll height so the page still scrolls.
2. **Stacked rows** — each record becomes a key/value block with 3–5 priority fields and
   a "View details" affordance.
3. **Card list** that preserves the fields needed to decide, with detail on tap.

Keep sort/filter/search available at every size. Numeric columns stay aligned; tabular
numerals remain. If a table cannot fit, the mobile alternative is a different component,
not a smaller font.

## Touch, overflow, and text

- Touch targets **≥ 44×44 px** with ≥ 8 px between adjacent targets; do not place
  destructive actions within thumb-slip distance of primary ones.
- Eliminate horizontal overflow: `scrollWidth <= clientWidth` on `html` and `body` at
  every tested width, including 320 px. Check for fixed widths, `100vw` + padding,
  unbroken strings/URLs, wide tables, and absolutely positioned decoration.
- Wrap long words/URLs/code (`overflow-wrap: anywhere` only where needed); never clip
  headings or controls.
- Body text stays ≥ 16 px on mobile; do not use < 12 px for meaningful labels. Line length
  stays comfortable; avoid full-bleed paragraphs on tablet.
- Respect `env(safe-area-inset-*)` for fixed bars/sheets.

## Responsive type and spacing

- Fluid type with `clamp()`; display sizes scale down more than body sizes.
- Re-decide hierarchy on mobile: keep the H1/body ratio ≥ 1.45× but avoid a hero that eats
  the first screen. Section spacing scales down without losing rhythm; keep one spacing
  scale (4/8 px base).
- Controls grow, not shrink, on touch: inputs ≥ 44 px tall, 16 px text to avoid iOS zoom.

## Motion on mobile

- Keep transitions short (100–200 ms), transform/opacity only, and honor
  `prefers-reduced-motion`.
- Drawers/sheets animate in one direction with a scrim; do not animate layout properties
  that cause reflow during scroll.

## Per-viewport acceptance checklist

**Desktop (1440×1000)**
- [ ] Full navigation, multi-column composition, detailed tables, sidebars/context panels.
- [ ] Primary action unmistakable; no overflow/clipping; hover and focus distinct.

**Tablet (768×1024)**
- [ ] Grid rebalanced (not just fewer cards); navigation simplified without losing routes.
- [ ] Touch targets ≥ 44 px; density re-decided; no truncated labels or clipped fields.

**Mobile (390×844 and 320×640)**
- [ ] Mobile-first order: job → primary signal → primary action → details.
- [ ] Navigation uses drawer/bottom bar; current route visible; search never truncated.
- [ ] Tables use a designed mobile alternative; charts remain readable with a summary.
- [ ] Dialogs are sheets/full-screen; close and primary action reachable; focus trapped.
- [ ] No horizontal overflow at either width; no clipped headings/controls.
- [ ] Body ≥ 16 px, targets ≥ 44 px, safe areas respected, reduced motion honored.
- [ ] Decoration reduced; no desktop-only hover affordances required to use the app.

## Anti-patterns

- Squeezing desktop nav/search into the mobile header.
- Treating tablet as "desktop at 768" with no density decision.
- Hiding critical content or actions instead of relocating them.
- Fixed heights that clip wrapped text; `100vw` layouts that overflow with padding.
- Shrinking a table's font instead of changing its format.
- Declaring responsive success from one mobile screenshot.

## Evidence

Capture and **inspect** the real rendered app at all four widths (see
[visual-verification.md](visual-verification.md)). A passing overflow metric alone is not
responsive quality; confirm the composition, priority, and controls in the images.

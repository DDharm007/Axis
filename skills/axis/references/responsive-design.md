# Responsive Design — Adapt the Hierarchy, Not Just the Width

> Do not shrink a desktop layout to fit a phone. Adapt content hierarchy to the space available.

## Purpose

Define responsive behavior that keeps the primary workflow usable and the hierarchy intact across desktop, tablet, and mobile.

## Breakpoint Strategy

- Adopt a small, intentional breakpoint set (e.g., ~640 / 768 / 1024 / 1280). Prefer content-driven breakpoints over device names.
- Design **mobile-first** where practical; enhance upward.
- Test the AXIS standard viewports: Desktop `1440×1000`, Tablet `768×1024`, Mobile `390×844`.

## Layout Transformation

- **Desktop → tablet**: reduce columns, collapse secondary regions, tighten spacing proportionally.
- **Tablet → mobile**: single primary column; sidebar → drawer/sheet; tables → stacked rows or scroll region with pinned columns; multi-pane → sequential.
- **Navigation**: top nav → hamburger/drawer or bottom bar for thumb reach; keep current location clear.
- **Dialogs**: centered modal → full-width sheet; ensure close and primary action stay reachable.

## Responsive Typography & Spacing

- Fluid type with `clamp()`; keep body readable (≥ ~16px) and display from overflowing.
- Scale section spacing down on small screens without removing rhythm.
- Maintain measure (≈ 60–75ch) with max-widths.

## Content Prioritization

- Decide what changes at each size: what stacks, what hides behind disclosure, what becomes a scroll region.
- Never hide essential content or actions on mobile — relocate or reflow them.
- Reorder visually *and* in DOM to keep reading/logical order correct.

## Tables & Dense Data

- Do not shrink a wide table into illegibility.
- Options: horizontal scroll with pinned first column, stacked key-value rows, or a card-per-record view with the most important fields.
- Keep sort/filter accessible at every size.

## Touch Targets & Overflow

- Touch targets ≥ 44×44px with adequate spacing.
- Eliminate horizontal overflow (test `scrollWidth > clientWidth`).
- Handle long words, URLs, and code with wrapping/`overflow-wrap`; avoid clipped headings (`overflow`/ellipsis only where intentional).

## Images & Media

- Responsive images (`srcset`/`sizes`), correct aspect ratios, no layout shift.
- Avoid fixed heights that crop content when text wraps.

## Testing

- Resize continuously (not just at breakpoints) to catch mid-range breakage.
- Verify no horizontal scrollbars, no clipped controls, no trapped focus.
- Test touch (tap, swipe, reachability) and keyboard at each viewport.

## Anti-Patterns

- Shrinking desktop UI verbatim on mobile.
- Hiding critical content/actions on small screens.
- Fixed heights that clip wrapped text.
- Horizontal overflow from unbroken strings or fixed-width elements.
- Sidebar that becomes unusable without a drawer successor.

## Checklist

- [ ] Layout transforms (not just shrinks) at each breakpoint.
- [ ] Primary workflow remains complete on mobile.
- [ ] No horizontal overflow at 1440/768/390.
- [ ] Touch targets ≥ 44px; dialogs sized for mobile.
- [ ] Tables restructured, not crushed.
- [ ] Reading/logical order preserved across reflow.

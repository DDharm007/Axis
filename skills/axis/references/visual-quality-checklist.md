# Visual Quality Checklist — Inspect Before Claiming Done

> Run this after rendering and before declaring completion. It mirrors the 12 dimensions inspected by `axis verify-visual`.

## The 12 Dimensions

| # | Dimension | What to verify |
| --- | --- | --- |
| 1 | **Visual hierarchy** | One clear primary focus per screen; secondary/supporting content clearly subordinate; heading/body scale ratio ≈ ≥ 1.45×. |
| 2 | **Information architecture** | Navigation reflects the real content model; labels clear; users can find primary tasks quickly. |
| 3 | **Typography** | Consistent scale and weights; comfortable measure and leading; no clipped/overflowing headings; numbers aligned. |
| 4 | **Spacing** | Consistent spacing scale; rhythm between sections; proximity groups related items; no cramped or broken gaps. |
| 5 | **Composition** | Layout archetype fits the product; regions aligned; asymmetry intentional; not a repeated template. |
| 6 | **Content density** | Appropriate for audience; dense where it should be (ops), calm where it should be (editorial); not empty, not cluttered. |
| 7 | **Component consistency** | Shared language across buttons/inputs/cards; full states; consistent radii/borders/iconography. |
| 8 | **Interaction clarity** | Affordances obvious; hover/focus/active/selected/disabled distinct; every control works. |
| 9 | **Data visualization** | Real data; the right chart for the question; varied idioms; legends/tooltips; accessible summaries. |
| 10 | **Responsive quality** | 1440 / 768 / 390 (+320) no overflow or clipping; mobile-first order; nav model (drawer/bottom bar); tables restructured; dialogs as sheets; search never truncated; hierarchy adapts. |
| 11 | **Accessibility** | Contrast (text ≥ 4.5:1), visible focus, keyboard paths, labels, color not sole meaning, reduced motion. |
| 12 | **Completeness** | Every page is a full experience; real data and states; empty/loading/error handled; no dead links. |

## Objective Checks (measured)

- **Overflow**: `scrollWidth <= clientWidth` at each viewport, including 320 px.
- **Mobile composition**: nav is a drawer/bottom bar, search is not truncated, tables use a
  designed mobile variant, dialogs become reachable sheets.
- **Touch targets**: ≥ 44×44 px on mobile; no hover-only affordances required.
- **Clipping**: no heading/control where `scrollWidth > clientWidth`.
- **Contrast**: lowest text contrast ≥ 4.5:1 (≥ 3:1 large); count low-contrast nodes.
- **Heading/body ratio**: computed font sizes produce ≈ ≥ 1.45×.
- **Card clutter**: no embedded raw `<select>`/heavy controls inside kanban/summary cards.
- **Chart variety**: SVG visualizations present and varied (sparkline/area/donut/bars).
- **Console/network**: zero console errors; no failed requests (e.g., favicon 404).

## Using with the AXIS Runtime

- Run `axis verify-visual --repo . --url <url> --max-iterations 3`.
- Treat every Critical/Major finding as a real defect. Fix, then re-capture.
- Inspect the preserved iteration screenshots (`iter-1/`, `iter-2/`, ...) with `read_file` alongside the structured critique report.
- Do not pass audit while visual findings remain unresolved (`NODE-DYN-*` corrective tasks).

## Manual Review Pass

Even with green metrics, view real screenshots and ask:

1. Does this look deliberately designed, or auto-generated?
2. Is the primary action unmistakable on each screen?
3. Any color, gradient, glass, glow, or animation without a purpose?
4. Does the content feel real and product-specific?
5. Does it hold up at mobile width and with keyboard only?
6. On mobile, is the composition re-decided (order, nav, tables, sheets) rather than scaled?

## Evidence

Follow [visual-verification.md](visual-verification.md). Screenshots must be opened and
inspected, not just captured; record the route, viewport, and observation behind each
claim. Use [design-quality-checklist.md](design-quality-checklist.md) as the working
checklist during implementation.

## Fail Conditions

- Horizontal overflow or clipped headings at any target viewport.
- Low-contrast body text or color-only status.
- Placeholder/fake content or non-functional controls.
- Missing empty/loading/error states.
- Repeated identical page layouts for unlike content.
- Any animation without purpose or reduced-motion support.

## Sign-Off

- [ ] All 12 dimensions reviewed.
- [ ] Objective checks measured and passing.
- [ ] Rendered screenshots inspected.
- [ ] Fail conditions cleared.
- [ ] Functionality, accessibility, and responsiveness verified.

# Quality Budgets — Measurable Guardrails

> Hard, checkable budgets that separate a designed interface from a generic one. These map to the objective telemetry `axis verify-visual` and the browser probe collect, so they can be verified — not just asserted.

Treat breaches as defects to fix, not preferences.

## Typography Budget

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Font families | ≤ 2 (+1 optional mono) | grep CSS font-family declarations |
| Body size | ≥ 16px (≥ 14px secondary only) | computed styles |
| Heading/body ratio | ≥ 1.45× (target 1.6–2.0×) | computed font sizes |
| Body line-height | 1.5–1.7 | computed |
| Body measure | 60–75ch | content max-width |
| Clipped headings | 0 (`scrollWidth <= clientWidth`) | element metrics |
| Heading order | single logical `h1`→`h2`… | DOM semantics |

## Color Budget

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Brand accents | 1 primary accent (+ semantic set) | token audit |
| Body text contrast | ≥ 4.5:1 | WCAG ratio |
| Large text / UI borders | ≥ 3:1 | WCAG ratio |
| Color-only meaning | 0 instances | manual + DOM |
| Defined state tokens | hover/active/focus/selected/disabled all present | token/CSS audit |
| Light & dark | both pass contrast | per-theme check |

## Spacing & Layout Budget

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Spacing base | single scale (4px or 8px) | token/margin audit |
| Arbitrary one-off paddings | avoid; justify any | CSS review |
| Primary action per screen | exactly 1 dominant | visual review |
| Horizontal overflow | 0px at 1440 / 768 / 390 / 320 | `scrollWidth <= clientWidth` |
| Clipped controls | 0 | element metrics |
| Repeated identical layouts | 0 across unlike routes | route comparison |
| Mobile composition | re-decided per route (order, nav, tables, sheets) | 390/320 screenshots |
| Touch targets | ≥ 44×44px | element metrics |

## Component Budget

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Non-functional controls | 0 | interaction test |
| Missing required states | 0 (see component-design.md) | state audit |
| Keyboard reachable | all interactive elements | tab-through |
| Visible focus | all focusable elements | keyboard test |
| Raw `<select>` in kanban/summary cards | 0 | DOM audit |
| Icon set | 1 consistent set | visual review |

## Data & Content Budget

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Lorem ipsum / fake names | 0 | content review |
| Placeholder pages | 0 | route review |
| Empty / loading / error states | present on data views | manual |
| Chart variety | ≥ 2 idioms where charts are core | SVG audit |
| Charts with real data | 100% | data review |
| Console errors / failed requests | 0 | console/network |

## Motion Budget

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Purposeful animation | 100% (state/usability only) | review |
| Routine UI transition | 100–200ms | computed |
| `prefers-reduced-motion` | honored | media query |
| Expensive animated props | 0 (transform/opacity only) | CSS review |

## Pass Rule

An interface is **not done** while any Critical/Major budget is breached. Record each breach, fix it, and re-measure. Do not trade accessibility or completeness budgets for visual flourish.

## Budget vs. Design Language

Budgets are language-agnostic floors. A design language may impose *stricter* rules (e.g., neo-industrial tabular numerals, brutalism contrast on loud accents), never looser ones.

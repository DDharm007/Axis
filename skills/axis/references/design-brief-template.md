# Design Brief Template — Decide Before You Code

> Fill this brief before writing UI. A filled brief is the cheapest defense against generic output. Keep it short; record only real decisions.

Do this after [design-intelligence.md](design-intelligence.md) and [existing-project-awareness.md](existing-project-awareness.md), and before implementation.

## The Brief

```
PRODUCT
- Name / one-line purpose:
- Category:            (SaaS / dev tool / marketplace / editorial / creative / ops / ...)
- Primary audience:    (daily experts / first-timers / buyers / operators / creators)
- Primary workflow:    (the 1–3 task loops the UI exists for)
- Success = the user can:

DIRECTION
- Design language:     (explicit request, or chosen from the selection matrix)
- Why this language fits the product:
- Brand personality:   (calm / technical / premium / playful / editorial / ...)
- References to avoid: (clichés this product must NOT resemble)

SYSTEM (decide once, reuse everywhere)
- Type:    families (max 2 + optional mono), scale ratio, heading/body ratio target
- Color:   base + one brand accent + semantic set; light/dark; contrast target
- Space:   base unit + scale steps; container widths; breakpoints
- Surfaces: background / surface / elevated / border / overlay roles
- Radius & elevation policy:

STRUCTURE
- Routes/pages (each with primary action):
- Navigation model:    (top bar / sidebar / tabs / command palette)
- Layout archetype per route: (dashboard / list-detail / table / editor / editorial / auth / ...)

RESPONSIVE
- Desktop → tablet → mobile transformation per region:
- What collapses, what moves to drawer/sheet, what stays:

RISKS
- Anti-generic risks for THIS product (from anti-generic-ui.md):
- Accessibility risks (contrast, keyboard, motion):
- Existing-system constraints (tokens/components to reuse):
```

## Worked Example (abbreviated)

```
PRODUCT
- Purpose: engineering ops command center for small software teams
- Category: SaaS / dev tool
- Audience: daily expert engineers + engineering managers
- Primary workflow: triage tasks by status, inspect project health, adjust workload
- Success = manager can see risk and reassign work in < 2 minutes

DIRECTION
- Design language: Neo-Industrial (dense, technical, tabular)
- Why: operators need many signals at once; trust via precision
- Avoid: generic four-stat-card dashboard, purple gradients, decorative charts

SYSTEM
- Type: Inter (UI) + JetBrains Mono (numerals); ratio 1.25; heading/body ~1.8×
- Color: dark base + blue accent + status set (ok/warn/critical/info); text ≥ 4.5:1
- Space: 4px base; 24/32/48 section rhythm; breakpoints 390/768/1024/1280
- Surfaces: bg/surface/surface-2/border/scrim tokens; 8px radius; borders over shadows
- Radius/elevation: small radius, flat surfaces, border-defined zones

STRUCTURE
- Routes: Command Center (review risk), Projects (open detail), Tasks (triage/board), Team (rebalance)
- Nav: collapsible sidebar + command palette
- Archetypes: dashboard (command center), list-detail (projects), table+board (tasks), grid (team)

RESPONSIVE
- Desktop: sidebar + multi-region grid; Tablet: narrower sidebar, stacked regions;
  Mobile: drawer nav, single column, tables → stacked rows + pinned key column

RISKS
- Anti-generic: avoid stat-card row, fake sparklines, identical card grids
- A11y: status not color-only; keyboard row focus; focus visible on dark
- Constraints: reuse tokens; no new UI library
```

## Gate

Do not start implementation until the brief is filled. Re-check it during [visual-quality-checklist.md](visual-quality-checklist.md); if the rendered result drifts from the brief, either fix the result or revise the brief deliberately.

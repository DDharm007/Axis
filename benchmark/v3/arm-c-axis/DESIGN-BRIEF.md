# Arm C — AXIS Design Brief (filled before coding)

Loaded references: `design-intelligence.md`, `design-language-selection.md`,
`neo-industrial.md`, `design-brief-template.md`, `quality-budgets.md`,
`page-composition-recipes.md`, `content-and-microcopy.md`, `anti-generic-ui.md`,
`typography.md`, `color-systems.md`, `spacing-and-layout.md`, `micro-interactions.md`,
`responsive-design.md`, `accessibility.md`, `visual-quality-checklist.md`.

## Product

ATLAS is the operations nerve center for a 40-engineer platform org: delivery leads,
on-call SREs, and engineering managers. They open it to answer one question — *what is
at risk right now, and who is carrying it?* Sessions are short and repeat many times a
day; density and scan-ability matter more than delight.

## Design direction (one language)

**Neo-industrial**: warm paper ground, hairline grid, charcoal ink, safety-orange
signal color, mono telemetry type. The interface should read like a well-kept control
room instrument panel, not a marketing dashboard.

Rejected: purple/indigo SaaS gradients (Arm A/B territory), glassmorphism (unreadable
for dense tables), brutalism (hostile for all-day ops use).

## Type system

- Display/labels: **Bahnschrift** (DIN-style, installed on Windows) — headings, nav,
  uppercase micro-labels with wide tracking.
- Body: **Segoe UI** — 14 px / 1.45, readable dense copy.
- Telemetry: **Cascadia Mono / Consolas** — IDs, counts, dates, chart labels, tabular
  numerals. (3 distinct families; budgets require ≥ 2.)
- H1 34 px vs body 14 px = 2.43× (budget ≥ 1.45×).

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| paper | `#f3efe6` | page ground |
| panel | `#fbf9f3` | surfaces |
| ink | `#191c1e` | primary text (14.8:1 on paper) |
| steel | `#4a5662` | secondary text (6.4:1) |
| hairline | `#d9d2c2` | borders / rules |
| signal | `#c2410c` | primary CTA, critical accents (4.9:1 on paper) |
| green | `#1f6f43` | healthy / done (5.5:1) |
| amber | `#8a5a00` | review / warning (5.1:1) |
| blue | `#2e5a86` | in-progress / info (5.6:1) |

All body-size text ≥ 4.5:1; large ≥ 3:1.

## Composition (per route)

- **Overview**: status strip → KPI ticker with sparklines → velocity chart + ranked risk
  register → project comparison bars + capacity gauges → recent activity ledger.
- **Projects**: list-detail ledger; selecting a project reveals its task manifest.
- **Tasks**: dense kanban (4 columns) or telemetry table; single primary CTA (New task).
- **Team**: roster with capacity bars and open-task chips.

## Content

Real seeded engineering data (14 tasks, 4 projects, 5 engineers, incident IDs
INC-2xx), honest derived metrics (velocity series computed from task points), empty and
filter states written in operator language, mono IDs everywhere.

## Interaction and motion

- 120–160 ms ease-out transitions; hover shift on rows; focus-visible rings; no
  decorative animation loops; `prefers-reduced-motion` honored.
- Validation inline; Escape closes the editor; aria-live for result counts.

## Risks / mitigations

- Dense table overflow on 390 px → scroll container with min-width + edge fade.
- Mono small caps harming legibility → floor 11 px mono, letterspaced only for labels.
- Warm paper + orange can feel retro-brutal → keep hairlines thin, spacing generous,
  color usage semantic and sparse.

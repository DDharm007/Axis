# V0.5 Shared Prompt — 6. Analytics Product ("PRISM")

Build **PRISM**, a polished product-analytics application, as a responsive web application
using plain HTML, CSS, and JavaScript (no build step, no framework, no external libraries or
CDNs; system-installed fonts only). It should feel like a real analytics product, not a
generic dashboard template.

Provide three connected routes through clear navigation:

1. **Overview** — a date-range control, key metrics (active users, conversion, median session,
   events), a real time-series chart, a conversion funnel, and a **segments list** (name,
   definition, users, conversion, trend) that is searchable and filterable.
2. **Funnels** — a step-by-step funnel (Visit → Signup → Activate → Purchase) with counts,
   conversion between steps, drop-off table, and a breakdown by platform.
3. **Retention** — a weekly cohort retention heatmap (real computed percentages), a retention
   curve, and a breakdown table.

Use realistic, interconnected seed data (events roll up into users/funnels/cohorts; computed
percentages must match the counts). Persist saved segments in `localStorage`. Every visible
control must work: date range, segment create/filter, search, drill-down toggles, navigate.

**Design direction (follow it):** minimal, data-dense analytics — off-white ground, ink text,
a single teal accent, hairline rules, tabular numerals, quiet typography with a strong
numeric hierarchy, and charts that answer specific questions. No gradients, no decorative
charts, no rounded-card soup.

**Responsive:** compose desktop (1440×1000), tablet (768×1024), mobile (390×844), and narrow
mobile (320×640). Mobile needs a mobile-first order (headline metric + primary chart first),
drawer or bottom navigation, full-width search, simplified chart labels with a text summary,
a designed table alternative, and zero horizontal overflow. The cohort heatmap must remain
readable or become a scrollable region with a visible affordance.

**Accessibility:** semantic HTML, visible focus, keyboard-operable navigation/dialogs,
labelled inputs, ≥ 4.5:1 body contrast, 44px touch targets, reduced-motion support, meaningful
empty/loading/error states, and data not conveyed by color alone (labels/values present).

**Test contract (required, for automated evaluation):**
- `#globalSearch` — always-visible search input in the header; filters the `[data-item]`
  segments on the Overview route.
- `#primaryAction` — the route's main action ("New segment"); opens `#appDialog`.
- `#appDialog` — dialog/panel with `role="dialog"` containing `#appForm`; `[name="title"]`
  is the segment name; submitting creates a segment that is visible in the page and persists
  after reload. Escape closes the dialog and focus returns to the invoker.
- `[data-item]` — every repeated record (segment row, cohort row) on the current route.
- `a[data-nav]` — the three navigation links (`#/overview`, `#/funnels`, `#/retention`).
- `#navToggle` — mobile navigation toggle (visible below 768px).
- `#appMain` — the main route container; `#appStatus` — polite status announcements.

The application must run with zero console errors, zero failed requests, and no horizontal
overflow at 1440 / 768 / 390 / 320. Create complete, real content — no placeholders or dead
links.

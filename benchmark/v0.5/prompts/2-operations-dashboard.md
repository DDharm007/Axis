# V0.5 Shared Prompt — 2. SaaS Operations Dashboard ("HARBOR CONTROL")

Build **HARBOR CONTROL**, a polished operations dashboard for a regional fulfillment network,
as a responsive web application using plain HTML, CSS, and JavaScript (no build step, no
framework, no external libraries or CDNs; system-installed fonts only). It should feel like a
real commercial operations product, not a demo dashboard.

Provide three connected routes through clear navigation:

1. **Command** — the state of operations now: site status, inbound/outbound queue depth,
   SLA-risk count, staff on shift, a throughput chart with an incident marker, and a
   **work queue** list of items (id, site, type, priority, age, owner) that is searchable
   and filterable by status.
2. **Sites** — three fulfillment sites with capacity gauges, dock utilization, backlog trend,
   and site leads; selecting a site reveals its current work.
3. **Tasks** — a dense queue board or table with create, edit, status change, and delete;
   empty/loading states; one primary action.

Use realistic, interconnected seed data (sites own tasks and staff; computed totals must
match the rows). Persist tasks in `localStorage` so edits survive reloads. Every visible
control must work: create/edit/delete tasks, change status, search, filter, navigate.

**Design direction (follow it):** neo-industrial control room — warm paper ground, hairline
grid, charcoal ink, a single safety-orange signal color, monospaced telemetry for IDs and
counts, condensed/technical display labels. Dense and scannable, like a well-kept instrument
panel. Do not use a generic blue SaaS style, stock rounded cards, or decorative charts.

**Responsive:** compose desktop (1440×1000), tablet (768×1024), mobile (390×844), and narrow
mobile (320×640). Mobile needs a mobile-first order (queue and primary action first), a
drawer or bottom navigation, full-width search, a designed table/board alternative, sheet
dialogs, and zero horizontal overflow. Tablet rebalances grids and density.

**Accessibility:** semantic HTML, visible focus, keyboard-operable navigation/dialogs, labelled
inputs, ≥ 4.5:1 body contrast, 44px touch targets, reduced-motion support, and meaningful
empty/loading/error states. Status must not rely on color alone.

**Test contract (required, for automated evaluation):**
- `#globalSearch` — always-visible search input in the header; filters the `[data-item]`
  records on the Command route (work queue).
- `#primaryAction` — the route's main action ("New task"); opens `#appDialog`.
- `#appDialog` — dialog/panel with `role="dialog"` containing `#appForm`; `[name="title"]`
  is the task title; submitting creates a record that is visible in the page and persists
  after reload. Escape closes the dialog and focus returns to the invoker.
- `[data-item]` — every repeated record on the current route.
- `a[data-nav]` — the three navigation links (`#/command`, `#/sites`, `#/tasks`).
- `#navToggle` — mobile navigation toggle (visible below 768px).
- `#appMain` — the main route container; `#appStatus` — polite status announcements.

The application must run with zero console errors, zero failed requests, and no horizontal
overflow at 1440 / 768 / 390 / 320. Create complete, real content — no placeholders or dead
links.

# V0.5 Shared Prompt — 5. Editorial Website ("THE LONG WAY")

Build **THE LONG WAY**, a polished independent travel magazine, as a responsive web
application using plain HTML, CSS, and JavaScript (no build step, no framework, no external
libraries or CDNs; system-installed fonts only). No external photography — use deterministic
CSS/SVG art (maps, route diagrams, type-led covers) instead of stock images. It should feel
like a real editorial publication, not a blog template.

Provide three connected routes through clear navigation:

1. **Home** — a masthead, a featured story with a strong editorial opening, a searchable story
   index (title, region, year, reading time, dek), and a "Pitch desk" listing user-submitted
   pitches.
2. **Article** — a full long-form story: headline, standfirst, byline, reading time, measured
   body copy, pull quote, a route/region figure, and related stories. The route works for
   `#/article` (default) and `#/article/<id>`.
3. **Archive** — all stories filterable by region and year, with counts and empty states.

Use realistic, interconnected seed data (stories have regions, years, authors; computed
reading times must match word counts). Persist submitted pitches in `localStorage`. Every
visible control must work: search, filter, open stories, submit a pitch, navigate.

**Design direction (follow it):** Swiss editorial — white paper, black ink, a single red
accent, strict grid, strong serif/sans pairing, large headline scale, hairline rules,
marginalia, and generous reading measure. It must not look like a dashboard or a generic
card blog.

**Responsive:** compose desktop (1440×1000), tablet (768×1024), mobile (390×844), and narrow
mobile (320×640). Mobile needs an editorial mobile order (story first), drawer or bottom
navigation, full-width search, preserved reading measure, scaled display type, and zero
horizontal overflow. Long headlines and long words must wrap, never clip.

**Accessibility:** semantic HTML with one `h1` per page, visible focus, keyboard-operable
navigation/dialogs, labelled inputs, ≥ 4.5:1 body contrast (especially body text), 44px touch
targets, reduced-motion support, and meaningful empty states.

**Test contract (required, for automated evaluation):**
- `#globalSearch` — always-visible search input in the header; filters the `[data-item]`
  stories on the Home route.
- `#primaryAction` — the route's main action ("Submit a pitch"); opens `#appDialog`.
- `#appDialog` — dialog/panel with `role="dialog"` containing `#appForm`; `[name="title"]`
  is the pitch title; submitting adds a pitch that is visible in the Pitch desk and persists
  after reload. Escape closes the dialog and focus returns to the invoker.
- `[data-item]` — every repeated record (story, archive row, pitch) on the current route.
- `a[data-nav]` — the three navigation links (`#/home`, `#/article`, `#/archive`).
- `#navToggle` — mobile navigation toggle (visible below 768px).
- `#appMain` — the main route container; `#appStatus` — polite status announcements.

The application must run with zero console errors, zero failed requests, and no horizontal
overflow at 1440 / 768 / 390 / 320. Create complete, real content — no placeholders or dead
links.

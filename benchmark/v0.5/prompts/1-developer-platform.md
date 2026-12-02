# V0.5 Shared Prompt — 1. Developer Platform ("RELAY")

Build **RELAY**, a polished developer platform for an API gateway company, as a responsive web
application using plain HTML, CSS, and JavaScript (no build step, no framework, no external
libraries or CDNs; system-installed fonts only). It should feel like a real commercial
developer product, not a generic admin dashboard.

Provide three connected routes through clear navigation:

1. **Overview** — the operational picture: requests today, p95 latency, error rate, spend,
   a request-volume chart with a real time axis, and a **services list** with per-service
   status, region, owner, and today's traffic. The services list must be searchable.
2. **API Keys** — a table of keys (name, prefix, scopes, created, last used, status) with
   create, rotate, and revoke actions. Never show a full secret after creation beyond a
   masked prefix.
3. **Usage** — per-hour request volume by service, p50/p95 latency comparison, top error
   codes, and a recent request log (time, service, status, latency).

Use realistic, interconnected seed data (services own keys and usage; computed totals must
match the rows). Persist state in `localStorage` so created keys/listings survive reloads.
Every visible control must work: create/rotate/revoke keys, search, route navigation, and
the primary action.

**Design direction (follow it):** technical, terminal-modern developer platform — near-black
graphite surfaces, one phosphor-lime accent, monospace for identifiers, keys, and code,
compact information density, precise alignment. It must not read as a generic SaaS dashboard
(no purple gradients, no four equal stat cards as the whole page, no rounded-card soup).

**Responsive:** compose desktop (1440×1000), tablet (768×1024), mobile (390×844), and narrow
mobile (320×640). Mobile needs its own information order and navigation model (drawer or
bottom navigation), a full-width search, a designed alternative to wide tables, reachable
dialogs, and zero horizontal overflow. Tablet is rebalanced, not just narrower.

**Accessibility:** semantic HTML, visible focus, keyboard-operable navigation/dialogs,
labelled inputs, ≥ 4.5:1 body contrast, 44px touch targets, reduced-motion support, and
meaningful empty/loading/error states.

**Test contract (required, for automated evaluation):**
- `#globalSearch` — always-visible search input in the header; filters the `[data-item]`
  records on the Overview route (services).
- `#primaryAction` — the route's main action ("Create API key"); opens `#appDialog`.
- `#appDialog` — dialog/panel with `role="dialog"` containing `#appForm`; `[name="title"]`
  is the key name; submitting creates a record that is visible in the page and persists
  after reload. Escape closes the dialog and focus returns to the invoker.
- `[data-item]` — every repeated record (service, key, log row) on the current route.
- `a[data-nav]` — the three navigation links (`#/overview`, `#/keys`, `#/usage`).
- `#navToggle` — mobile navigation toggle (visible below 768px).
- `#appMain` — the main route container; `#appStatus` — polite status announcements.

The application must run with zero console errors, zero failed requests, and no horizontal
overflow at 1440 / 768 / 390 / 320. Create complete, real content — no placeholders or dead
links.

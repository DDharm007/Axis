# V0.5 Shared Prompt — 3. Marketplace ("KILN")

Build **KILN**, a polished marketplace for small-batch ceramics and home objects, as a
responsive web application using plain HTML, CSS, and JavaScript (no build step, no framework,
no external libraries or CDNs; system-installed fonts only). No external photography — render
product imagery with deterministic CSS/SVG art per item (patterns, glazes, shapes). It should
feel like a real curated commerce product, not a template storefront.

Provide three connected routes through clear navigation:

1. **Discover** — a searchable, filterable product grid: name, maker, price, material,
   edition size, and a deterministic visual tile per product. Filters by material/category,
   sort by price/newest, and a result count. This grid must be searchable.
2. **Product** — a selected product detail: large visual, story, specs, maker, price,
   shipping, edition availability, quantity, and an add-to-cart action. The route works for
   `#/product` (default item) and `#/product/<id>`.
3. **Studio** — the seller workspace: listings table with status, views, price, stock, and a
   primary "Add listing" action; creating a listing persists and appears in the table.

Use realistic, interconnected seed data (makers own products; computed totals must match).
Persist listings/cart in `localStorage`. Every visible control must work: search, filter,
sort, add to cart, add listing, navigate.

**Design direction (follow it):** warm editorial commerce — cream paper, clay and olive
accents, a characterful serif display face, generous type, asymmetric editorial grid,
hairline rules, and calm product presentation. It must not look like a generic card grid with
a blue SaaS header.

**Responsive:** compose desktop (1440×1000), tablet (768×1024), mobile (390×844), and narrow
mobile (320×640). Mobile needs its own product-first order, drawer or bottom navigation,
full-width search, a filter sheet, two-up or one-up product tiles, and zero horizontal
overflow. Tablet reflows the editorial grid rather than merely narrowing it.

**Accessibility:** semantic HTML, visible focus, keyboard-operable navigation/dialogs, labelled
inputs, ≥ 4.5:1 body contrast, 44px touch targets, reduced-motion support, meaningful
empty/loading/error states, and price/stock not conveyed by color alone.

**Test contract (required, for automated evaluation):**
- `#globalSearch` — always-visible search input in the header; filters the `[data-item]`
  products on the Discover route.
- `#primaryAction` — the route's main action ("Add listing" on Discover header); opens
  `#appDialog`.
- `#appDialog` — dialog/panel with `role="dialog"` containing `#appForm`; `[name="title"]`
  is the listing name; submitting creates a listing that is visible in the page and persists
  after reload. Escape closes the dialog and focus returns to the invoker.
- `[data-item]` — every repeated record (product card, listing row) on the current route.
- `a[data-nav]` — the three navigation links (`#/discover`, `#/product`, `#/studio`).
- `#navToggle` — mobile navigation toggle (visible below 768px).
- `#appMain` — the main route container; `#appStatus` — polite status announcements.

The application must run with zero console errors, zero failed requests, and no horizontal
overflow at 1440 / 768 / 390 / 320. Create complete, real content — no placeholders or dead
links.

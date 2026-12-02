# RELAY — AXIS V0.5.0 Design Brief (Arm C)

## Product understanding
RELAY is an API gateway developer platform for backend/platform engineers. Primary workflow:
check traffic and service health, then manage keys. Audience reads dense data quickly and
lives in a terminal; they value precision, mono identifiers, and fast scanning over
decoration.

## Spine and accents
- **Spine:** Neo-Industrial (terminal-modern). Graphite surface, hairline grid, phosphor-lime
  functional accent, status LEDs.
- **Accents:** none from other languages; the grid and type carry the identity.
- Explicitly avoided: equal KPI-card row, purple gradients, rounded-card soup, decorative charts.

## Foundations
- Type: Bahnschrift (display), Segoe UI (body), Cascadia Mono (identifiers, numbers).
- Color: `--bg #0c1116`, `--panel #11171d`, `--line #222c34`, `--ink #e7efea`, `--dim #9db0a6`,
  `--lime #c4f24e`, `--red #ff7a6b`, `--amber #f4c95d`. Body contrast ≥ 7:1.
- Space: 4/8 pt scale; 1 px hairlines instead of shadows; radius 3 px.

## Composition contract
- Desktop 1440: header command bar; overview uses an asymmetric 8/4 split — volume chart with a
  real 00–24 time axis and service table (7 columns) on the left; a compact "signal" rail
  (latency, error rate, spend, deploy note) on the right. Not four equal stat cards.
- Tablet 768: signal rail moves under the chart; table keeps 5 priority columns; nav compact.
- Mobile 390: two-tier header (brand + menu, then full-width search). Drawer holds nav; the
  services table becomes stacked service cards (status LED, name/region, owner, requests, p95,
  errors). Primary action stays reachable in the page header.
- Narrow 320: no overflow; cards and drawer must fit.

## Components
- Status LED dot + text; mono numerals with tabular figures; keys table with scopes chips and
  working create/rotate/revoke; dialog is a sheet on mobile (bottom-anchored), centered on desktop,
  focus-trapped, Escape closes, focus returns.
- States: empty search result row; aria-live status; focus-visible ring 2 px lime.

## Accessibility
Labeled inputs, `aria-current` nav, dialog labelled, keyboard paths for all controls, 44 px
targets, reduced-motion media query.

## Verification plan
Capture 1440/768/390/320 + interactions; inspect every route; check contrast, overflow, clipped
text, touch targets, focus in dialog, Escape, create + persist. Fix and re-inspect.

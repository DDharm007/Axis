# HARBOR / control — design brief (Arm C, AXIS V0.5.0)

Product: berth and gate operations console for a container terminal. Dispatchers triage open tickets against SLA clocks, watch gate throughput, and hand over shifts.

## Spine

"Harbour dispatch paper": warm off-white stock, ink typography, amber hazard marks, pine green for healthy state, red for breaches. Analogue logbook feel with digital precision — ruled tables, ticket stubs, monospaced clocks. No gradients, no purple, no card-grid dashboard.

## Foundations

- Type: Segoe UI (display + body), Consolas (IDs, clocks, meters). H1 34–40px/700, body 14–15px/1.55, labels 11px caps tracking .08em.
- Colour: paper `#f5f2e9`, sheet `#fdfbf5`, ink `#1b241d`, dim `#4d564d`, line `#d9d2c0`, amber ink `#92400e`, amber mark `#d97706`, pine `#14532d`, red `#b91c1c`.
- Spacing: 8px base; section rhythm 18/26px; panels use 1px rules not shadows.

## Composition contract

- Desktop (≥1120): header strip with full-width search; ticker line under the page title; 2.4fr/1fr split — ticket ledger left, shift board rail right. Ticker, not four stat cards.
- Tablet (768–1119): rail drops below ledger; ticket rows keep column headers.
- Mobile (<720): two-tier header (brand+burger, then full-width search); filter chips scroll horizontally; ticket rows become stubs (ID + priority flag + subject + zone/owner line + SLA meter); drawer nav; new-ticket dialog is a bottom sheet with focus trap.
- 320: no horizontal page scroll; chips wrap; long subjects wrap.

## Components

Ticket rows with priority flag (P1 amber bar), SLA meter (CSS width, red when breaching), LED-free ink ticks. Filters are segmented buttons. Shift board shows crew capacity as hairline meters. Dialog bottom-sheet on mobile.

## Interaction & a11y

Skip link, focus trap in dialog, Escape closes and restores focus to the trigger, visible focus rings (2px amber offset), `aria-current` on nav, live status region for create/filters, 44px minimum targets, reduced-motion honoured.

## Verification plan

Capture queues/incidents/shifts at 1440×1000, 768×1024, 390×844, 320×640; check overflow, contrast, clipped text, small targets, console/network errors, and the create+persist contract; inspect every screenshot and correct defects before publishing.

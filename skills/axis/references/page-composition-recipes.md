# Page Composition Recipes — Concrete Route Layouts

> Build pages from a deliberate region map, not from a repeated card template. Each recipe states the regions, hierarchy, primary action, responsive transformation, and the generic trap to avoid.

Use with [product-ui-patterns.md](product-ui-patterns.md) for category intent and [spacing-and-layout.md](spacing-and-layout.md) for grid/spacing mechanics.

## App Shell

- **Regions**: top bar or sidebar (navigation) · main content · optional contextual panel/inspector.
- **Hierarchy**: content is the star; chrome recedes.
- **Primary action**: one global create/primary action, consistently placed.
- **Responsive**: sidebar → drawer on mobile; keep current location visible.
- **Avoid**: a shell so heavy it shrinks the content on every route.

## Category → composition routing

Choose the region map from the product's workflow, not from a default dashboard. Concrete
starting points (refine per route):

| Category | Primary composition | Supporting regions | Generic trap |
| --- | --- | --- | --- |
| Developer platform | Dense resource shell: overview → keys/usage/docs as a sub-workflow; keyboard/command palette | Monospace identifiers, copyable code, status/usage tables, quick-start rail | Marketing spacing, one hero chart, no code |
| Operations dashboard | Status strip → primary signal (queue/incident/velocity) → detail table/board | Contextual filters, owned risks, activity ledger | Four equal stat cards + decorative chart |
| Marketplace | Discovery: search + faceted filters + results grid; product detail as its own route | Seller/trust signals, comparison, saved items, cart | One card grid with no filtering or detail |
| Creative application | Canvas/workspace dominant; tools adjacent; inspector secondary | Layers/objects, property panel, history/undo | Blocking modals over the work area |
| Editorial website | Masthead → measured article column → figures → related; archive as list | Pull quotes, captions, reading progress | Full-width body text, identical cards |
| Analytics product | Time/scope controls → key question chart → breakdowns/tables | Funnels/retention, segments, exports, annotations | Decorative charts with no question |

Mobile changes the composition, not just the width: the primary composition becomes the
first screen; supporting regions move below, into a sheet/drawer, or into a detail route.
See [responsive-design.md](responsive-design.md).

## Dashboard / Command Center

- **Regions**: header with time range/scope · a primary hero region answering the core question · a secondary band of supporting signals · a detail region (table/list) · optional activity.
- **Hierarchy**: the primary region is visibly dominant; supporting signals are quieter.
- **Primary action**: the main review/act action for the workspace.
- **Responsive**: grid regions stack; keep the single most important signal above the fold on mobile.
- **Avoid**: the four-equal-stat-card row as the whole dashboard; decorative charts.

## List → Detail (Master–Detail)

- **Regions**: filter/search bar · list · detail pane (inline on wide screens, route on narrow).
- **Hierarchy**: list shows the few fields needed to choose; detail holds depth.
- **Primary action**: act on the selected record.
- **Responsive**: two-pane collapses to list→detail navigation; back affordance clear.
- **Avoid**: duplicating the same card grid for both list and detail.

## Table Admin

- **Regions**: toolbar (search/filters/bulk) · table with sticky header · pagination.
- **Hierarchy**: rows scannable; numeric columns aligned; status legible.
- **Primary action**: create/primary mutation; bulk actions secondary.
- **Responsive**: horizontal scroll with pinned key column, or stacked key-value rows; never crush.
- **Avoid**: unguarded destructive actions; color-only status.

## Task Board (Kanban)

- **Regions**: board header (filters/view switch) · columns · cards · drag affordances.
- **Hierarchy**: column status clear; card shows title + key meta (assignee, priority, due).
- **Primary action**: create task; move task between columns.
- **Responsive**: horizontal column scroll or a status-grouped list on mobile; card detail in a drawer.
- **Avoid**: embedding raw `<select>` controls in every card; keep editing in a drawer/dialog.

## Editor / Canvas

- **Regions**: canvas (dominant) · tool palette · properties/inspector · status.
- **Hierarchy**: the work area dominates; tools are adjacent, not modal.
- **Primary action**: the core editing operation; keep undo/redo obvious.
- **Responsive**: collapse inspectors into drawers; keep the canvas usable.
- **Avoid**: blocking the canvas with modals for routine edits.

## Editorial / Article

- **Regions**: masthead · measured article column · figures/captions · related nav.
- **Hierarchy**: headline type leads; single reading measure.
- **Primary action**: read/continue; a quiet CTA if any.
- **Responsive**: preserve measure and hierarchy; scale display type down.
- **Avoid**: full-width body text; identical cards for unrelated content.

## Auth / Onboarding

- **Regions**: focused form · brand/proof aside (optional) · minimal nav.
- **Hierarchy**: one job (sign in / sign up); errors clear; progress if multi-step.
- **Primary action**: single submit.
- **Responsive**: single column; aside hidden on mobile.
- **Avoid**: distractor-heavy hero competing with the form.

## Settings

- **Regions**: section nav · grouped settings forms · save/status.
- **Hierarchy**: groups by concern; destructive settings isolated.
- **Primary action**: save (with clear saved/unsaved state).
- **Responsive**: section nav → select/stacked accordions.
- **Avoid**: one endless ungrouped form.

## States: Empty / Loading / Error

- **Empty**: explain why it is empty and offer the next action (not a blank panel).
- **Loading**: skeletons matching final layout for content areas; spinners only for short actions.
- **Error**: what failed, what to do, and a retry; never a dead end.
- **Avoid**: hiding states or showing raw technical errors to end users.

## Composition Rule

Every route gets its own region map from the recipes above (or a justified new one). If two
unlike routes share an identical layout, you have a template problem — restructure one to
fit its content. Define the mobile composition for each route at the same time as desktop;
a route is not composed until both are decided.

# Component Design — A Coherent, Complete Component System

> Components share one design language while distinguishing themselves by purpose and hierarchy.

## Purpose

Define how to design components with complete states, sensible variants, and consistent behavior — so the interface feels engineered, not assembled from mismatched parts.

## The State Contract

Every interactive component must define its meaningful states. Not every state applies to every component, but decide deliberately:

| State | Meaning | Requirement |
| --- | --- | --- |
| **Default** | Resting | Baseline styling |
| **Hover** | Pointer over | Visible but subtle change |
| **Focus** | Keyboard/AT focus | Clear, high-contrast focus ring |
| **Active/Pressed** | Being activated | Distinct press feedback |
| **Selected** | Chosen (tabs, rows, toggles) | Distinct from hover |
| **Disabled** | Not available | Muted but legible, non-interactive |
| **Loading** | Pending | Progress or skeleton; prevent double-submit |
| **Error** | Invalid/failed | Clear message + recovery path |
| **Empty** | No data | Helpful explanation + next action |

Hover, selected, and focus must be visually **distinct layers** — a row can be selected *and* hovered *and* focused at once.

## Core Components

- **Buttons**: one primary action per surface; clear secondary/tertiary; consistent sizing; pressed + disabled + loading states.
- **Inputs & textareas**: visible labels (not placeholder-only), clear focus, inline error text, disabled state.
- **Selects/comboboxes**: keyboard accessible, searchable when lists are long, clear selected state.
- **Search**: debounced, clear affordance, empty/“no results” states.
- **Navigation** (top bar / sidebar / tabs): current-location indication, collapsible with remembered state.
- **Dialogs & drawers**: focus trap, Escape to close, scrim, clearly separated footer actions.
- **Cards**: only when items are comparable; consistent padding, clear hierarchy within.
- **Tables**: semantic headers, sorting/filtering affordances, sticky header for long lists, row states.
- **Data visualizations**: real data, accessible summaries, legend contrast; vary idioms (line/area/bar/donut/sparkline) by the question asked.
- **Tooltips**: supplemental only, never sole carrier of critical info; keyboard reachable.
- **Dropdowns/menus**: roving focus, Escape to close, type-ahead optional.
- **Notifications/toasts**: non-blocking, dismissible, `aria-live`; avoid stealing focus.
- **Badges/status**: shape + text + color; consistent semantics.
- **Progress**: determinate when possible; indeterminate otherwise.
- **Empty/loading/error states**: designed, not afterthoughts.
- **Pagination / infinite scroll**: predictable position; accessible controls.
- **Filters**: visible active filters, clear/reset, counts where useful.
- **Command palette**: fuzzy search, keyboard-first, grouped results.
- **Forms**: grouped fields, clear validation (on blur/submit), helpful error copy, single primary submit.

## Visual Cohesion with Purpose

- Shared language: same radii, spacing, type roles, color tokens across components.
- Purposeful differences: a destructive button, a primary CTA, and a quiet link must look different *in hierarchy*, not just color.
- Do not make every component visually identical; do not invent one-off styles.

## Functional Honesty

- Never ship decorative controls that do not perform their advertised function (fake toggles, non-working charts, dead menu items).
- If something is a preview/mock, label it and disable it honestly.

## Responsive Components

- Collapse patterns where appropriate (sidebar → drawer, table → stacked rows).
- Keep touch targets ≥ 44px on touch; maintain spacing between targets.
- Dialogs become full-width sheets on small screens; ensure focus and close remain reachable.

## Accessibility Baseline

- Semantic elements (`button`, `a`, `input`, `label`, `nav`, `dialog`) before ARIA.
- Keyboard operable with visible focus; correct roles and states (`aria-expanded`, `aria-selected`, `aria-invalid`).
- Manage focus on open/close of dialogs/menus.
- Announce async changes with `aria-live` where appropriate.

## Implementation Guidance

```css
:root { --radius: 10px; --focus: 0 0 0 3px rgba(29,78,216,.45); }
.btn { border-radius: var(--radius); padding: 10px 16px; font-weight: 600;
       transition: background-color 150ms, box-shadow 150ms; }
.btn:focus-visible { outline: none; box-shadow: var(--focus); }
.btn:disabled { opacity: .55; cursor: not-allowed; }
.btn[aria-busy="true"] { cursor: progress; }
```

- Build a small primitive set, then compose. Centralize states in the primitive.
- Keep component APIs minimal; avoid variant explosion.

## Anti-Patterns

- Missing/weak focus states; hover-only affordances.
- Placeholder-only form labels; errors without messages.
- Fixed-height components that clip content.
- Every card visually identical; every chart a decorative bar.
- Non-functional controls.
- Inconsistent states across similar components.

## Checklist

- [ ] Relevant states are designed (hover/focus/active/selected/disabled/loading/error/empty).
- [ ] Hover, selected, and focus are visually distinct.
- [ ] Components share one language but differ by purpose/hierarchy.
- [ ] All controls actually function.
- [ ] Keyboard and screen-reader usable.
- [ ] Responsive patterns defined.

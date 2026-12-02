# Component Design — Complete States, Consistent Language, Mobile Variants

> Components share one design language while distinguishing themselves by purpose and
> hierarchy. Consistency means coherent rules, not identical appearance.

## Purpose

Define how to design components with complete states, sensible variants, honest behavior,
and deliberate mobile replacements — so the interface feels engineered, not assembled from
mismatched parts.

## The state contract

Every interactive component defines the states that apply to it. Hover, selected, and focus
must be visually **distinct layers** — a row can be selected *and* hovered *and* focused.

| State | Meaning | Requirement |
| --- | --- | --- |
| Default | Resting | Baseline styling |
| Hover | Pointer over | Visible but subtle change (never the only affordance) |
| Focus-visible | Keyboard/AT focus | High-contrast ring, ≥ 3:1 against adjacent colors |
| Active/Pressed | Being activated | Distinct press feedback |
| Selected | Chosen (tabs, rows, chips, toggles) | Distinct from hover; persists |
| Disabled | Not available | Muted but legible, non-interactive, explained when non-obvious |
| Loading | Pending | Progress/skeleton; prevent double-submit; `aria-busy` |
| Error | Invalid/failed | Message adjacent to the field/action + recovery path |
| Empty | No data | Explanation + next action |

## Per-component obligations

Check every component the product actually uses; not every row needs every state, but the
decision must be deliberate.

| Component | Must have | Mobile variant |
| --- | --- | --- |
| Button (primary/secondary/quiet/destructive) | Default/hover/focus/active/disabled/loading; one primary per surface; 44 px touch height | Full-width or thumb-reachable when it is the route's primary action |
| Text input / textarea | Visible label (not placeholder-only), focus, invalid + message, disabled, autocomplete | ≥ 44 px tall, 16 px text, correct input types/keyboards |
| Select / combobox | Keyboard support, search when long, clear selected/disabled | Native select is acceptable on touch; otherwise a sheet |
| Search | Debounced, clear/reset, results count, no-results state | Full-width field or icon→full-width sheet; never truncated |
| Navigation | Current location, hover/focus, keyboard, collapsed state remembered | Drawer/bottom bar with marked current item; `aria-expanded` |
| Tabs / segmented control | Selected distinct, roving focus, panels labelled | Horizontally scrollable or replaced by a select |
| Dialog / modal | Focus trap, Escape, scrim, labelled title, footer actions, return focus | Full-width sheet/full-screen; close + primary always reachable |
| Drawer / sheet | Focus trap, scrim, Escape/backdrop close, body scroll lock | Bottom sheet with handle + safe-area padding |
| Table | Semantic headers, sticky header, sort affordances, row states, numeric alignment | Scroll with sticky key column, stacked rows, or card list |
| Kanban card | Title + key meta, selected/focus, drag affordance (if draggable) | Status-grouped list; edit in a sheet, not inline raw controls |
| Card | Only when items are comparable; internal hierarchy; real states | Full-width cards; avoid dense grids |
| Chart | Real data, legend/labels, accessible summary, tooltip/focus | Simplified labels, preserved question, text summary |
| Dropdown / menu | Roving focus, Escape, click-outside, type-ahead optional | Full-width action sheet for long menus |
| Toast / notification | Non-blocking, dismissible, `aria-live`, no focus steal | Above safe area; do not cover primary action |
| Badge / status | Shape + text + color (never color alone), consistent semantics | Keep text; do not shrink below legibility |
| Form | Grouped fields, labels, inline validation on blur/submit, one primary submit | Single column; sticky submit only if it does not cover fields |
| Empty state | Explains why + next action, consistent illustration/type | Same, stacked and centered |
| Loading state | Skeleton matching final layout for content; spinner only for short actions | Skeletons sized to mobile layout |
| Error state | What failed, what to do, retry | Same, full-width |
| Pagination | Predictable position, accessible controls, current page | Larger targets; "Load more" often better |

## The loading contract

- Content regions show **skeletons that match the final layout**; do not flash a spinner
  over an empty page.
- Action buttons enter a pending state (`aria-busy="true"`, disabled) and prevent
  double-submit; success/failure is announced.
- Slow data (> ~300 ms) should not shift layout when it arrives; reserve space.
- Never leave an indefinite spinner without context or a way out.

## The error contract

- Field errors: adjacent text, `aria-invalid`, `aria-describedby`, focus the first error.
- Page/action errors: what failed, why (if known), and a retry or recovery path.
- Never surface raw stack traces to end users; never fail silently.
- Destructive actions: confirm with the object named, or provide undo.

## Mobile component rules

- Replace, do not crush: table→cards, rail→drawer, modal→sheet, filter rail→filter sheet.
- All targets ≥ 44×44 px with spacing; destructive actions separated from primary ones.
- Sticky bars/sheets respect safe-area insets and never cover the primary action or form.
- Hover-only information must have a touch equivalent (tap, always-visible, or disclosure).

## Consistency audit (run before done)

1. Inventory every interactive element on every route; list its states. Missing focus/
   disabled/error states are defects.
2. Compare like components across routes: same radii, border, height, padding, icon weight,
   type role. Differences must be justified by purpose.
3. Tab through the whole app: every control reachable, focus visible, order logical, no traps
   except dialogs/menus that release on close.
4. Exercise each control: does it do what it advertises? Any dead item is a defect.
5. Trigger validation, loading, empty, and error states intentionally; confirm they are
   designed, not default browser output.
6. Inspect at 390 px: every component has a mobile variant, not a squeezed desktop one.

## Visual cohesion with purpose

- Shared language: same radii, spacing, type roles, color tokens, icon set across components.
- Purposeful differences: destructive vs. primary vs. quiet actions differ in hierarchy, not
  just hue.
- Do not make every component identical; do not invent one-off styles.

## Accessibility baseline

- Semantic elements before ARIA (`button`, `a`, `input`, `label`, `nav`, `dialog`).
- Correct roles/states (`aria-expanded`, `aria-selected`, `aria-invalid`, `aria-busy`).
- Manage focus on open/close and after route changes; announce async changes.
- Keyboard operable with visible focus; Escape closes overlays; focus returns to invoker.

## Implementation guidance

```css
:root { --radius: 8px; --focus: 0 0 0 3px rgba(46,90,134,.55); --control-h: 40px; }
.btn { border-radius: var(--radius); min-height: var(--control-h); padding: 0 14px;
       font-weight: 600; transition: background-color 140ms, box-shadow 140ms; }
.btn:focus-visible { outline: 2px solid transparent; box-shadow: var(--focus); }
.btn:disabled { opacity: .55; cursor: not-allowed; }
.btn[aria-busy="true"] { cursor: progress; }
@media (pointer: coarse) { .btn, .input { min-height: 44px; } }
```

- Build a small primitive set, then compose; centralize states in the primitive.
- Keep component APIs minimal; avoid variant explosion.

## Anti-patterns

- Missing/weak focus states; hover-only affordances; color-only status.
- Placeholder-only labels; errors without messages.
- Fixed heights that clip content; desktop-only components on touch.
- Every card identical; every chart a decorative bar.
- Non-functional controls; inconsistent states across similar components.

## Checklist

- [ ] Relevant states are designed per component (hover/focus/active/selected/disabled/loading/error/empty).
- [ ] Hover, selected, and focus are visually distinct.
- [ ] Components share one language but differ by purpose/hierarchy.
- [ ] Loading, empty, and error states are designed, not accidental.
- [ ] Every control actually functions; no dead affordances.
- [ ] Every component has a deliberate mobile variant at 390/320.
- [ ] Keyboard and screen-reader usable; focus managed.

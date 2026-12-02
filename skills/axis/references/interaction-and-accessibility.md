# Interaction & Accessibility — One Acceptance Procedure

> Every visible control must have a purpose and work. Accessibility is not a separate
> pass at the end; it is how the product is operated.

Use with [component-design.md](component-design.md) for component states and
[micro-interactions.md](micro-interactions.md) for motion. This file is the **acceptance
procedure**: run it before claiming the interface is complete.

## The three operating paths

Test the product three ways. A defect on any path is a defect.

1. **Pointer path** — click, hover, drag, scroll, open/close overlays.
2. **Keyboard path** — Tab/Shift+Tab, Enter/Space, Escape, arrows where expected.
3. **Touch path** — tap, swipe, long content, 390/320 width, safe areas.

## Interaction acceptance

For every route, verify:

- [ ] Every button/link does what its label says; no dead or decorative controls.
- [ ] Navigation works and marks the current location; back/forward behaves.
- [ ] Search returns sensible results, shows a count, and has a no-results state.
- [ ] Filters apply, show active state, can be cleared, and compose with search.
- [ ] Menus/dropdowns open, close on selection, Escape, and click-outside.
- [ ] Dialogs open, trap focus, close on Escape/backdrop/cancel, and do what they promise.
- [ ] Forms validate on blur/submit with inline messages; valid submit succeeds; invalid
      submit focuses the first error and announces it.
- [ ] Data changes are reflected immediately; relevant data persists across reload.
- [ ] Loading, empty, error, and success states exist and are understandable.
- [ ] Destructive actions confirm (naming the object) or offer undo.
- [ ] No interaction causes a console error or a broken layout.

## Focus management

- **Dialogs/sheets**: move focus to the dialog, trap Tab within it, Escape closes, and focus
  returns to the invoker. Background content is inert (`inert`/`aria-hidden` + no pointer).
- **Drawers/menus**: same discipline; do not strand focus behind a scrim.
- **Route changes**: move focus to the new page heading (or a skip target) and update the
  document title where the host framework allows.
- **Validation**: focus the first invalid field; link errors with `aria-describedby`.
- **Skip link**: first Tab stop, visible on focus, jumps to main content.
- **Focus visible**: never remove outlines without a replacement ring of ≥ 3:1 contrast.

## Semantics and labels

- Prefer native elements: `button`, `a[href]`, `input`, `select`, `label`, `nav`, `main`,
  `dialog`; add ARIA only when native semantics fall short.
- Every input has a programmatic label; icon-only buttons have accessible names.
- One `h1` per page; headings descend logically; landmarks are labelled if multiple.
- Status updates use `aria-live` (polite for counts, assertive only for errors); toasts do
  not steal focus.
- Images conveying meaning have alt text; decorative images are `alt=""`.
- Color is never the sole carrier of meaning (status = color + text/shape).

## Contrast, targets, and motion

- Body text ≥ 4.5:1; large text/UI borders ≥ 3:1; focus rings ≥ 3:1.
- Touch targets ≥ 44×44 px; pointer targets ≥ 24×24 px minimum.
- Text resizes to 200% without loss of content/function; reflow at 320 px.
- Honor `prefers-reduced-motion`: remove non-essential transitions, keep state feedback.
- Motion communicates state/feedback/navigation only; 100–200 ms for routine UI; animate
  transform/opacity, not layout-triggering properties.

## Keyboard route test (script)

1. Tab from the URL bar: skip link appears, then header controls in visual order.
2. Reach the primary action without a pointer; activate it.
3. Open the primary dialog: focus lands inside; Tab cycles; Escape closes; focus returns.
4. Open navigation on a narrow viewport with the keyboard: drawer receives focus; Escape
   closes.
5. Trigger a form error with the keyboard only: message announced, focus moved.
6. Leave the page: no keyboard trap remains.

## Evidence

Record the interactions you actually ran (route, control, expected/actual). Screenshots of
the result are supporting evidence, not proof of keyboard behavior. Do not claim a
keyboard/AT check you did not perform.

## Fail conditions

- Any control that does not work; any keyboard trap or unreachable primary action.
- Invisible focus; color-only status; unlabelled inputs.
- Validation that does not explain the error or does not move focus.
- Dialog/sheet that cannot be closed or does not return focus.
- Motion that ignores reduced-motion or blocks interaction.

## Checklist

- [ ] Pointer, keyboard, and touch paths all complete the primary workflow.
- [ ] Focus management is correct for dialogs, drawers, menus, route changes, and errors.
- [ ] Semantics, labels, and live regions are correct.
- [ ] Contrast, target sizes, reflow, zoom, and reduced-motion pass.
- [ ] Loading/empty/error/success states are designed and announced.
- [ ] Interactions were actually exercised and recorded.

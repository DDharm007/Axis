# Accessibility & Usability — Non-Negotiable Baseline

> Visual sophistication must never compromise usability. Accessibility is part of quality.

## Purpose

Ensure every interface is operable by keyboard, readable by assistive technology, understandable, and robust — not just visually polished.

## Semantics First

- Use native elements: `button`, `a`, `input`, `select`, `label`, `nav`, `main`, `header`, `dialog`.
- Prefer ARIA only to fill genuine gaps; incorrect ARIA is worse than none.
- Maintain one logical heading order (`h1` → `h2` → ...) and landmark regions.
- Use lists/tables for structured content (`<th scope>`, captions).

## Keyboard Navigation

- Everything operable by keyboard, in a logical tab order matching visual order.
- No keyboard traps; Escape closes dialogs/menus.
- Provide skip-to-content for nav-heavy layouts.
- Support common keys: Enter/Space activate, arrows within composite widgets, Escape cancels.
- Manage focus: move focus into opened dialogs/drawers, return it on close.

## Focus Visibility

- Every focusable element has a clear, high-contrast focus indicator; never `outline: none` without a replacement.
- Focus must be visible on any surface (including dark/translucent).

```css
:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
```

## Contrast

- Text ≥ 4.5:1; large text ≥ 3:1; UI components and state indicators ≥ 3:1.
- Verify muted text, placeholders, and disabled states.
- Test on every surface and both themes.

## Forms

- Every field has a visible, programmatically associated label.
- Errors: clear message, associated with the field (`aria-describedby`, `aria-invalid`), and announced.
- Required/optional states are explicit in text, not color alone.
- Group related fields (`fieldset`/`legend`).

## Images & Media

- Meaningful images have alt text; decorative images use `alt=""`.
- Provide captions/transcripts for media where applicable.
- Avoid text baked into images.

## Motion & Timing

- Respect `prefers-reduced-motion`; avoid flashing (> 3 flashes/sec) and disorienting motion.
- Do not impose time limits where avoidable; if required, allow extension.
- Auto-dismissing toasts/messages must be pausable or replaceable.

## Announcements & Live Regions

- Use `aria-live` (`polite`/`assertive`) for async updates (toasts, validation, counts).
- Do not steal focus for non-critical updates.

## Touch & Target Size

- Touch targets ≥ 44×44px with spacing; avoid tiny close buttons.
- Ensure gestures have non-gesture alternatives where critical.

## Color & Meaning

- Never encode meaning by color alone — pair with text/icon/pattern.
- Status (success/warning/danger) uses icon + text + color.

## Testing

- Keyboard-only pass through every primary workflow.
- Screen-reader spot check (headings, labels, announcements).
- Contrast-check tokens in every theme.
- Zoom to 200% and check reflow without loss.
- Confirm reduced-motion behavior.

## Anti-Patterns

- Div "buttons" without roles/keyboard handlers.
- Placeholder-only labels; errors without messages.
- Removed focus outlines; invisible focus on dark surfaces.
- Color-only status; low-contrast muted text.
- Focus traps and dialogs that ignore Escape.
- Motion that ignores reduced-motion preferences.

## Checklist

- [ ] Semantic elements and logical heading order.
- [ ] Fully keyboard operable with visible focus.
- [ ] Contrast passes in all themes/surfaces.
- [ ] Labels and error messages associated and announced.
- [ ] Meaning never color-only.
- [ ] Reduced motion honored; no harmful flashing.
- [ ] Touch targets and zoom/reflow verified.

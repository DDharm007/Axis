# Micro-Interactions & Motion — Purposeful Feedback

> Motion must communicate state or improve usability. If it does neither, remove it.

## Purpose

Define interaction feedback and motion that make the interface feel responsive and understandable without becoming distracting or inaccessible.

## Feedback States

- **Hover**: subtle, fast (≈ 80–150ms) change — background, border, underline, elevation.
- **Press/active**: immediate feedback; slightly faster than hover; confirm the tap registered.
- **Focus**: visible focus ring for keyboard, distinct from hover; never removed.
- **Selection**: persistent, distinct from hover and focus.
- **Transitions between states**: short and eased; the user should never wait for decoration.

## Component Transitions

- **Dialogs**: fade + slight scale/translate (~150–220ms); scrim fades with the panel.
- **Dropdowns/menus**: quick reveal with origin-aware transform; close faster than open.
- **Navigation**: indicate current location; animate only meaningfully (e.g., active indicator slide).
- **Toasts**: slide/fade in, auto-dismiss (or manual), `aria-live`.
- **Drag & drop**: show drop targets, lifted item, and valid/invalid states.
- **Scroll interactions**: sticky elements and reveal-on-scroll used sparingly.

## Loading Feedback

- **Perceived performance**: respond within ~100ms (skeleton, spinner, optimistic UI).
- **Skeletons**: match the final layout; avoid spinner-only for content areas.
- **Progress**: determinate when possible; announce completion.
- **Prevent double-submit**: disable + show pending state (`aria-busy`).

## Timing & Easing

- **Duration**: UI micro-interactions 100–200ms; larger transitions 200–300ms; avoid > 400ms for routine UI.
- **Easing**: ease-out for entrances, ease-in for exits, standard cubic-bezier for UI. Avoid linear except for continuous loops.
- **Only animate cheap properties**: `transform` and `opacity`. Avoid layout-thrashing properties.

```css
:root { --ease: cubic-bezier(.2,.8,.2,1); --dur: 180ms; }
.btn { transition: background-color var(--dur) var(--ease), transform var(--dur) var(--ease); }
.btn:active { transform: translateY(1px); }
.dialog { animation: pop var(--dur) var(--ease); }
@keyframes pop { from { opacity: 0; transform: scale(.98) translateY(4px); } to { opacity: 1; transform: none; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
}
```

## Reduced Motion

- Respect `prefers-reduced-motion`: disable transforms/parallax/reveals; keep instant state changes.
- Provide non-motion equivalents for any information conveyed by animation.
- Never rely on animation alone to communicate a change.

## Performance

- Avoid animating blur, box-shadow, width/height, or top/left (expensive).
- Cap simultaneous animations; avoid long-running decorative loops.
- Test on low-end/mobile; drop effects before dropping frame rate.

## Motion Personality

- Match motion to the design language: mechanical/snappy for industrial/skeuomorphic; calm for minimal; fluid for liquid glass; abrupt for brutalism.
- Keep it consistent across the product.

## Anti-Patterns

- Decorative animation with no informational purpose.
- Excessive parallax and scroll-jacking.
- Slow transitions that delay interaction.
- Animation as the only signal of a state change.
- Ignoring `prefers-reduced-motion`.
- Animating expensive properties and causing jank.

## Checklist

- [ ] Every animation communicates state or improves usability.
- [ ] Feedback is immediate; routine UI < 200ms.
- [ ] Reduced-motion is honored with static equivalents.
- [ ] Only transform/opacity animated for performance.
- [ ] Loading, pending, and completion states are clear.
- [ ] Motion matches the product's design language.

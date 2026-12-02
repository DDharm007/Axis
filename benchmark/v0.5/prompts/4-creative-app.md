# V0.5 Shared Prompt — 4. Creative Application ("TEMPO")

Build **TEMPO**, a polished browser-based pattern sequencer and pattern library for music
producers, as a responsive web application using plain HTML, CSS, and JavaScript (no build
step, no framework, no external libraries or CDNs; system-installed fonts only; no real audio
playback is required — simulate the transport visually). It should feel like a real creative
tool, not a dashboard.

Provide three connected routes through clear navigation:

1. **Studio** — the workspace: a 4-track × 16-step sequencer grid with clickable steps,
   per-track mute/solo, tempo control, a transport (play/pause) that moves a visible playhead,
   a pattern list of saved patterns that is searchable, and a primary "Save pattern" action.
2. **Library** — saved patterns with name, bars, tempo, tags, and last edited; load, duplicate,
   and delete actions.
3. **Kits** — sound kits (name, type, author, character, step count) with select/preview
   toggles and a details panel.

Use realistic, interconnected seed data (kits and patterns; computed counts must match).
Persist the current pattern and saved patterns in `localStorage`. Every visible control must
work: toggle steps, mute/solo, change tempo, save/load/duplicate/delete patterns, search,
navigate.

**Design direction (follow it):** retro-futurist studio — deep ink surfaces, amber and cyan
readouts, precise instrument-panel layout, monospaced numerals, step-grid as the hero, subtle
hardware-like controls. It must not look like a generic SaaS dashboard or use glassmorphism.

**Responsive:** compose desktop (1440×1000), tablet (768×1024), mobile (390×844), and narrow
mobile (320×640). Mobile needs a mobile-first order (grid + transport first), drawer or bottom
navigation, a horizontally scrollable step grid with a visible affordance, sheet dialogs,
full-width search, and zero horizontal overflow (the page itself must not scroll sideways).

**Accessibility:** semantic HTML, visible focus, keyboard-operable navigation/dialogs and step
toggles, labelled inputs, ≥ 4.5:1 body contrast, 44px touch targets, reduced-motion support
(the playhead may animate; honor prefers-reduced-motion), and meaningful empty/loading states.

**Test contract (required, for automated evaluation):**
- `#globalSearch` — always-visible search input in the header; filters the `[data-item]`
  saved patterns on the Studio route.
- `#primaryAction` — the route's main action ("Save pattern"); opens `#appDialog`.
- `#appDialog` — dialog/panel with `role="dialog"` containing `#appForm`; `[name="title"]`
  is the pattern name; submitting creates a pattern that is visible in the page and persists
  after reload. Escape closes the dialog and focus returns to the invoker.
- `[data-item]` — every repeated record (pattern, kit) on the current route.
- `a[data-nav]` — the three navigation links (`#/studio`, `#/library`, `#/kits`).
- `#navToggle` — mobile navigation toggle (visible below 768px).
- `#appMain` — the main route container; `#appStatus` — polite status announcements.

The application must run with zero console errors, zero failed requests, and no horizontal
overflow at 1440 / 768 / 390 / 320. Create complete, real content — no placeholders or dead
links.

# Visual Verification — Inspect the Real Rendered Product

> Code review and green metrics do not prove visual quality. Open the running app in a real
> browser, walk every route and viewport, look at the output, and fix what you see.

This reference is the **portable protocol** for hosts without the AXIS Rust runtime. Where
the runtime is active, it complements `axis verify-visual` — the runtime captures and
critiques; you still inspect the images and fix the findings.

## The protocol (11 steps)

1. **Run the actual application** — the real dev/prod build, not a fixture or a static
   mock. Note the URL and build.
2. **Open a real browser** (headless capture is allowed for evidence, but a visible pass
   catches focus/hover/scrolling issues).
3. **Walk every important route** in the product's navigation; do not sample one page.
4. **Inspect rendered output** at Desktop `1440×1000`, Tablet `768×1024`, Mobile `390×844`,
   plus narrow `320×640` where relevant.
5. **Capture genuine screenshots** from that browser at those sizes; no mockups, no edited
   images, no fabricated states.
6. **Exercise key interactions** — open the primary dialog, search, filter, change state,
   submit a form — and capture the relevant states.
7. **Identify visual weaknesses** against [design-quality-checklist.md](design-quality-checklist.md)
   and the 12 dimensions in [visual-quality-checklist.md](visual-quality-checklist.md).
8. **Identify interaction defects** via the keyboard/pointer/touch procedure in
   [interaction-and-accessibility.md](interaction-and-accessibility.md).
9. **Correct the defects** at the root (composition, tokens, states) — not by hiding them.
10. **Re-inspect the affected routes** at the same viewports; confirm the fix did not
    regress another region.
11. **Record the final evidence** (paths, viewport matrix, observations, remaining issues).

## Captured ≠ inspected

- A screenshot that was written to disk but never opened is **capture only**. Do not claim
  it was visually inspected.
- Do not claim browser integration if only DOM fixture tests ran.
- Do not claim accessibility verification from automated metrics alone; state what was
  actually tested.
- Every claim in a report must name the route, viewport, and observation that supports it.

## What to look at, per dimension

| Dimension | Look for in the image |
| --- | --- |
| Hierarchy | What does the eye hit first? Is it the intended primary content/action? |
| IA | Can you tell where you are and what this route is for? Are labels honest? |
| Typography | Scale contrast, measure, clipping, tabular alignment, readable numerics. |
| Spacing | Rhythm, alignment, cramped or floating regions, inconsistent gaps. |
| Composition | Does the layout fit this content, or is it a reusable template? |
| Density | Too sparse to be useful, or wall-of-data with no entry point? |
| Components | Same radii/borders/states; do hover/selected/focus differ? |
| Interaction | Are affordances obvious? Does anything look clickable but dead? |
| Data viz | Does each chart answer a real question? Labels/legend/summary present? |
| Responsive | Mobile order, nav model, tables, charts, sheets, truncation, overflow. |
| Accessibility | Contrast, focus visibility, target size, color-only meaning. |
| Completeness | Placeholder areas, missing states, unfinished pages, dead links. |

## Defect log format

Keep a short, factual log per inspection round:

```text
cycle: 2
route: /tasks (mobile 390)
finding: header search truncated to "Search worl"; nav cramped in one row
severity: major
fix: move search to full-width row; nav → drawer with aria-expanded
re-inspect: /tasks 390 + 320 — no truncation, drawer opens/closes, no overflow
evidence: screenshots/cycle-2/tasks-mobile.png
```

Severity: **critical** (broken/unusable), **major** (visibly wrong or inaccessible),
**minor** (polish). Fix critical/major before completion; list minors honestly.

## Evidence layout

Store raw screenshots and measurements next to the app or benchmark:

```text
<app>/evidence/
  desktop/route.png
  tablet/route.png
  mobile/route.png
  narrow/route.png
  interactions/dialog-open.png
  metrics.json
  defects.md
```

Do not delete failed-iteration evidence; it is the proof of the refinement loop.

## Honesty rules

- No fabricated screenshots, scores, or "before/after" images.
- Do not score dimensions you did not inspect; use qualitative notes instead of invented
  numbers.
- If a viewport or interaction was not tested, say so explicitly.
- Keep previous benchmark results as historical records; never rewrite old numbers.

## Sign-off

- [ ] Real app run and every route visited.
- [ ] 1440/768/390 (+320) captured and inspected.
- [ ] Interactions exercised and states captured.
- [ ] Defects logged with severity and fixes.
- [ ] Affected routes re-inspected after fixes.
- [ ] Remaining limitations stated honestly.

# V0.5.0 Methodology — Six-Category Three-Arm Benchmark

## Goal

Test whether AXIS V0.5.0 UI Design Intelligence generalizes beyond one dashboard category, and
whether it produces measurably better frontend results than (A) ordinary one-pass prompting and
(B) a generic iterative refinement loop — with the same model, host, stack, prompts, budget,
and harness.

## Applications (six independent workspaces)

| # | Category | App | Routes | Design direction in the prompt |
| --- | --- | --- | --- | --- |
| 1 | Developer platform | RELAY | overview / keys / usage | Terminal-modern, graphite + phosphor lime, mono identifiers |
| 2 | SaaS operations dashboard | HARBOR CONTROL | command / sites / tasks | Neo-industrial control room, paper + signal orange, mono telemetry |
| 3 | Marketplace | KILN | discover / product / studio | Warm editorial commerce, cream + clay + serif display |
| 4 | Creative application | TEMPO | studio / library / kits | Retro-futurist studio, ink + amber/cyan, instrument panel |
| 5 | Editorial website | THE LONG WAY | home / article / archive | Swiss editorial, white/ink/red, strict grid, large type |
| 6 | Analytics product | PRISM | overview / funnels / retention | Minimal data-dense, off-white + ink + teal, tabular numerals |

Prompts: [`prompts/`](prompts/). Each prompt is the *same* for all three arms of that app.

## Arms

| Arm | Method |
| --- | --- |
| **A — One-pass** | One prompt, one implementation pass. No design references, no critique loop, no deliberate iteration. Only mechanical repairs (crash, overflow, missing favicon). |
| **B — Iterative** | Same prompt; generic render → self-critique → fix loop (≥ 2 cycles) using general best practices, **without** AXIS references or budgets. |
| **C — Iterative + AXIS V0.5.0** | Same prompt; fill the AXIS design brief, load the matching references, implement, then run the render → capture → inspect → fix loop with the design-quality checklist and quality budgets. |

Arms are built in isolated directories under `apps/<category>/<arm>/`. No source is shared
between arms, and no previous benchmark application source is reused. Each arm is frozen
before evaluation (no edits during or after capture).

## Controls

- **Same prompt** per application, identical for all arms.
- **Same stack**: plain HTML/CSS/JS; no build step; no framework; no external libraries, CDNs,
  or web fonts; system-installed fonts only; deterministic CSS/SVG art instead of stock photos.
- **Same data requirements**: realistic interconnected seed data, computed totals that match
  rows, `localStorage` persistence, real empty/loading/error states.
- **Same test contract**: `#globalSearch`, `#primaryAction`, `#appDialog`, `#appForm`,
  `[name="title"]`, `[data-item]`, `a[data-nav]`, `#navToggle`, `#appMain`, `#appStatus`.
- **Same viewports**: desktop 1440×1000, tablet 768×1024, mobile 390×844, narrow 320×640.
- **Same harness**: [`capture.mjs`](capture.mjs) serves each frozen directory, captures real
  screenshots, measures telemetry, and runs the same functional checks for every arm.
- **Same budget**: one working session per arm/application; no extra tooling for Arm C beyond
  the AXIS skill references; no artificial weakening of A or B.

## Functional checks

The harness performs, on every arm:

1. **Navigation** — follow every `a[data-nav]`; each route must render content and not crash.
2. **Search** — record `[data-item]` count; a nonsense term must reduce it; a real term drawn
   from the first record must return a result.
3. **Dialog/focus/Escape** — `#primaryAction` opens `#appDialog`; focus lands inside; Escape
   closes it.
4. **Create + persistence** — submit `#appForm` with a unique title; the record appears; after
   reload it is still present.

These are behavioral checks, not visual judgements.

## Measurements

Per application and arm, the harness records: max horizontal overflow (incl. 320px), lowest
sampled text contrast, low-contrast node count, distinct font families, max SVG count per
view, H1÷body ratio, clipped nodes, small touch targets (mobile), truncated mobile search,
console errors, failed requests, and functional passes.

## Honest limitations

- **Single-agent simulation.** All 18 applications are produced by the same AI agent and model
  to control for model variance. This compares *process*, not different models.
- **Not production software.** These are benchmark applications; plain HTML/CSS/JS is chosen
  for fairness and reproducibility, not realism of a team stack.
- **Metrics are proxies.** Overflow/contrast/type/chart counts approximate quality; they do not
  replace human judgement. Screenshots are inspected, but by the same agent that built the
  arms.
- **Contrast sampling** caps at 400 visible text nodes per view and skips gradient/image
  backgrounds where the effective background is unknowable; counts are a floor, not an audit.
- **Search heuristic** uses one term per app; a search implementation that re-renders without
  filtering `[data-item]` would be caught, but nuanced relevance is not scored.
- **Create test leaves one record** (`ZZ V05 <app>`) in each frozen app; screenshots are taken
  before the functional pass, so visuals are unaffected.
- **Creative app audio** is simulated; **product/story imagery** is deterministic CSS/SVG art.
- **No fabricated results.** Every screenshot is captured from the real rendered app and every
  number comes from `capture.mjs`.

## Reading the results

Report per application and per metric. Do not claim AXIS wins every category unless the
measured evidence shows it; some categories may be close. Keep V3 and earlier results as
historical records; never rewrite them.

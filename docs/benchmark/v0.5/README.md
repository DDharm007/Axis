# AXIS V0.5.0 — Six-Application, Three-Arm UI Benchmark

This directory holds the V0.5.0 benchmark evidence. Every number in this file is produced by
`benchmark/v0.5/capture.mjs` against the apps in `benchmark/v0.5/apps/`; nothing is hand-written.
Screenshots are genuine browser captures (system Edge via playwright-core).

## Method

- **Six application prompts**, one per category: developer platform (RELAY/edge), operations
  dashboard (HARBOR/control), marketplace (DEPOT), creative app (NOCTURNE), editorial site
  (BROADSIDE), analytics product (TIDE).
- **Three arms per prompt**, each built in a fresh, isolated workspace:
  - **Arm A — one pass.** Single build from the prompt, no inspection loop.
  - **Arm B — ordinary iteration.** Up to three measured critique cycles without AXIS, using the
    same capture harness and the shared test contract.
  - **Arm C — iteration + AXIS V0.5.0.** Design brief (product understanding, spine, foundations,
    composition contract, components, a11y, verification plan), mobile-first composition, real
    screenshot inspection, and real corrective edits until the measured state held.
- **Equalised conditions.** Plain HTML/CSS/JS only — no frameworks, CDNs, web fonts or images.
  Three routes per app, the same shared contract (`#globalSearch`, `#primaryAction`, `#appDialog`,
  `#appForm [name="title"]`, `[data-item]`, `a[data-nav]`, `#navToggle`, `#appMain`, `#appStatus`).
- **Viewports.** Desktop `1440×1000`, tablet `768×1024`, mobile `390×844`, plus narrow `320×640`.
- **Functional contract** (per app): navigate all routes, search filters the first visible item,
  primary action opens a dialog, focus lands inside, Escape closes, submit creates an item, and the
  item survives a reload.

## Metric definitions

| metric | meaning |
| --- | --- |
| `overflow` | `scrollWidth − innerWidth` at 1440/768/390 (px, worst case) |
| `narrowOverflow` | same at 320×640 |
| `contrast` | lowest sampled text/background WCAG ratio (labels ≥ AA) |
| `lowNodes` | sampled nodes below their AA threshold |
| `h1/body` | rendered H1 font-size ÷ body font-size |
| `fonts` | distinct first-family fonts across body/h1/p/time/code |
| `svg` | maximum SVG elements in one view |
| `clipped` | visible text nodes with overflow and no ellipsis |
| `tap` | interactive targets smaller than 44×44 px (worst view) |
| `fn` | functional checks passed out of 7 |

## Measured results

### Developer platform — RELAY/edge

| arm | ov | narrow | contrast | low | h1/body | fonts | svg | clipped | tap | fn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 6.78 | 0 | 2.00 | 1 | 1 | 0 | 10 | 7/7 |
| B | 0 | 0 | 6.06 | 0 | 2.00 | 1 | 1 | 0 | 2 | 7/7 |
| **C** | **0** | **0** | **7.22** | **0** | **2.40** | **2** | **2** | **0** | **0** | **7/7** |

### Operations dashboard — HARBOR/control

| arm | ov | narrow | contrast | low | h1/body | fonts | svg | clipped | tap | fn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 5.09 | 0 | 2.14 | 1 | 1 | 0 | 21 | 7/7 |
| B | 0 | 0 | 4.91 | 0 | 2.14 | 1 | 1 | 0 | 14 | 7/7 |
| **C** | **0** | **0** | **5.78** | **0** | **2.62** | **2** | **0** | **0** | **0** | **7/7** |

### Marketplace — DEPOT

| arm | ov | narrow | contrast | low | h1/body | fonts | svg | clipped | tap | fn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 5.04 | 0 | 2.93 | 2 | 0 | 0 | 16 | 7/7 |
| B | 0 | 0 | 5.75 | 0 | 2.71 | 2 | 0 | 0 | 9 | 7/7 |
| **C** | **0** | **0** | **5.85** | **0** | **2.93** | **2** | **0** | **0** | **0** | **7/7** |

### Creative app — NOCTURNE

| arm | ov | narrow | contrast | low | h1/body | fonts | svg | clipped | tap | fn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 6.17 | 0 | 2.14 | 2 | 0 | 0 | 83 | 7/7 |
| B | 0 | 0 | 6.10 | 0 | 2.00 | 1 | 0 | 0 | 81 | 7/7 |
| **C** | **0** | **0** | **7.07** | **0** | **2.90** | **2** | **0** | **0** | **0** | **7/7** |

### Editorial site — BROADSIDE

| arm | ov | narrow | contrast | low | h1/body | fonts | svg | clipped | tap | fn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 6.57 | 0 | 3.11 | 2 | 1 | 0 | 16 | 7/7 |
| B | 0 | 0 | 5.37 | 0 | 2.93 | 1 | 6 | 0 | 4 | 7/7 |
| **C** | **0** | **0** | **6.76** | **0** | **2.80** | **1** | **0** | **0** | **0** | **7/7** |

### Analytics product — TIDE

| arm | ov | narrow | contrast | low | h1/body | fonts | svg | clipped | tap | fn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 4.74 | 0 | 2.14 | 1 | 1 | 0 | 5 | 7/7 |
| B | 0 | 0 | 4.69 | 0 | 2.00 | 1 | 1 | 0 | 4 | 7/7 |
| **C** | **0** | **0** | **5.56** | **0** | **2.62** | **2** | **0** | **0** | **0** | **7/7** |

## What the numbers support — and what they don't

Supported by this run:

- **Touch targets.** Arm C reaches **0 undersized targets in all six apps**. Arms A and B leave
  2–83 per app. This is the clearest, most repeatable V0.5.0 difference: the AXIS checklist forces
  44×44 audits at every viewport.
- **Contrast floors.** Arm C's lowest sampled contrast is `5.56` (TIDE); it is the best arm in
  five of six apps and equal-best in none of them by accident — every app was re-captured after
  the contrast floor failed at least once during the build.
- **Typographic scale.** Arm C's H1/body ratio is `2.40–2.93`, above both A and B in four of six
  apps, and never below the 1.45× component-discipline budget.
- **Functional contract.** All 18 builds pass 7/7; the contract was not weakened for any arm.

Not supported:

- **Overflow is saturated.** All 18 builds ended at 0 px overflow at all four viewports, because
  every arm was captured with the same harness and corrected within its allowed loop. Overflow no
  longer separates the arms at this scale; it separates good builds from unmeasured ones.
- **No aesthetic ranking.** These metrics measure legibility, structure and interaction, not taste.
- **Single-run data.** One capture run per app/arm; the harness is deterministic per build but the
  samples are not statistically aggregated.

## Honest limitations

- Composition quality was judged from screenshots by reading them, not by a user panel; the
  "design", "identity" and "category fit" claims in the release notes are qualitative.
- Arm B's cycle budget was three measured cycles; Arm A had one build plus harness-driven defect
  fixes discovered during baseline capture (for example, a 198 px overflow at 390 px in the
  analytics app), so "one pass" means one design pass, not one unmeasured artifact.
- Arm C reused its own earlier design-language vocabulary where the prompt category matched
  (neo-industrial for developer platform and operations), but each app produced a distinct
  palette, composition and component set.
- The 320 px check is overflow-focused; it does not re-run contrast or functional checks.

## Evidence layout

```
benchmark/v0.5/
  methodology.md          # equalised conditions and contract
  prompts/                # six application prompts
  capture.mjs             # Playwright harness (serves the app itself)
  apps/<app>/arm-{a,b,c}/ # three builds per app (+ DESIGN-BRIEF.md / iterations.md for C)
docs/benchmark/v0.5/
  README.md               # this file
  screenshots/<app>/arm-{a,b,c}/
                          # route-viewport PNGs + interaction shots + metrics.json
```

Per-app iteration logs for Arm B and Arm C (`iterations.md`) record cycle findings, fixes and
unaddressed weaknesses. Arm C design briefs (`DESIGN-BRIEF.md`) record the product understanding,
spine, foundations, composition contract and verification plan used before coding.

## Screenshot index (Arm C, representative)

| app | desktop | mobile |
| --- | --- | --- |
| developer-platform | `screenshots/developer-platform/arm-c/overview-desktop.png` | `screenshots/developer-platform/arm-c/overview-mobile.png` |
| operations-dashboard | `screenshots/operations-dashboard/arm-c/queues-desktop.png` | `screenshots/operations-dashboard/arm-c/queues-mobile.png` |
| marketplace | `screenshots/marketplace/arm-c/browse-desktop.png` | `screenshots/marketplace/arm-c/browse-mobile.png` |
| creative-app | `screenshots/creative-app/arm-c/board-desktop.png` | `screenshots/creative-app/arm-c/sequence-mobile.png` |
| editorial-site | `screenshots/editorial-site/arm-c/front-desktop.png` | `screenshots/editorial-site/arm-c/front-mobile.png` |
| analytics-product | `screenshots/analytics-product/arm-c/overview-desktop.png` | `screenshots/analytics-product/arm-c/retention-mobile.png` |

All captures are real screenshots of the served builds at the stated viewports.

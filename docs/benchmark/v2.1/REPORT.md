# AXIS V2.1 Comparative Benchmark Report — Prompt-Only vs AXIS V2.1 (ORBIT)

> **Note:** Screenshot assets for this experiment were retired when the V3 three-arm benchmark replaced the published image evidence (see [docs/benchmark/v3/README.md](../v3/README.md)). Text results, JSON logs, and raw evidence below are unchanged.

**Date:** December 2, 2026  
**Prompt:** Verbatim single-paragraph ORBIT request ([docs/benchmark/v2/shared-original-prompt.txt](../v2/shared-original-prompt.txt), SHA-256 `D9363CEE6C0D9E69D1424A90390DF688E7C56FD47C6C777DC5D8699F320A5F1E`)  
**Workspaces:**
- **Arm A (Prompt-Only):** `benchmark/v2.1/arm-a-prompt-only` (fresh React + TypeScript + Vite build by an isolated subagent without AXIS; frozen prior to Arm B)
- **Arm B (AXIS V2.1):** `benchmark/v2.1/arm-b-axis` (fresh build executed under `axis v0.2.1` layered planning, `task brief` waves, `verify`, `verify-visual` 12-dimension critique & refinement loop, and `audit`)

---

## 1. Executive Summary

Both arms built **ORBIT** completely from scratch from the identical single-paragraph natural-language prompt without reusing any V2.0 source code. Both builds pass their own unit tests (`9/9` Vitest each) and clean TypeScript builds, and **Arm A V2.1** produced a solid dark-theme Linear-style workspace shell with DORA metrics.

However, **AXIS V2.1 (`Arm B`) demonstrably outperformed Arm A across visual clarity, contrast accessibility, chart diversity, card restraint, responsive integrity, and end-to-end verification**, with direct visual evidence of AXIS V2.1 catching and fixing its own Iteration 2 defects before passing `axis audit`:

1. **Before/After Visual Refinement Proof Inside Arm B**:
   - In **Iteration 2 (`iter-2-before/`)**, `axis verify-visual` inspected all 10 desktop routes + Tablet (`768px`) + Mobile (`390px`) and opened **12 concrete WCAG Accessibility findings (`VISF-001`..`VISF-012`)** (`2.15:1` lowest measured text contrast from white initials on bright Amber `#f59e0b` and Emerald `#10b981` avatar badges) and automatically spawned **`NODE-DYN-001`..`NODE-DYN-004`**. Direct visual inspection of `01-desktop-page-command-center.png` also revealed a final-day upward spike in `computeBurndownSeries` and missing `Unassigned` pills on the Focus Queue.
   - Arm B executed `NODE-DYN-001`..`NODE-DYN-004` (`Primitives.tsx` luminance-adaptive dark avatar ink, `tokens.css` high-contrast semantic badge colors, `calculations.ts` monotonic burndown curve, `CommandCenterPage.tsx` `Unassigned` cue, and `index.html` inline SVG favicon to clear the `/favicon.ico` 404).
   - **Iteration 3/4 (`iter-4-after/`)** resolved **12/12** visual findings (`minContrast: 4.35:1..7.27:1`, `lowContrastCount: 0` on all 18 views, `0` console/network errors, `0px` overflow across Desktop/Tablet/Mobile) and passed `axis audit` (`passed: true`, **`47/47`** requirements verified, `22`-record anchored ledger).

---

## 2. Independent Side-by-Side Measurement Results ([results.json](results.json))

Evaluated identically via headless Microsoft Edge (`1440x1000`, `768x1024`, `390x844`) by [evaluate_orbit_v2_1.mjs](logs/evaluate_orbit_v2_1.mjs):

| Metric | Arm A (`Prompt-Only V2.1`) | Arm B (`AXIS V2.1`) |
| --- | ---: | ---: |
| Console / 404 errors | **1** (`404 Not Found`) | **0** |
| Network failures | **0** | **0** |
| Initial render & seed hydration | **PASS** | **PASS** |
| Top-level route navigation coverage | **6** views reachable cleanly | **8** dedicated views reachable cleanly |
| Create Task + reload persistence | **PASS** | **PASS** |
| Blank task validation caught (`[role="alert"]` / `:invalid`) | **FAIL** | **PASS** |
| Keyboard Command Palette (`Ctrl+K` + `Escape`) | **PASS** | **PASS** |
| Workspace switch & isolation | `false` (`select` locator not exposed on sidebar dropdown button) | **PASS** |
| Corrupted `localStorage` recovery | **PASS** | **PASS** |
| Horizontal overflow (`1440px` desktop routes) | `0px` | **`0px`** |
| Horizontal overflow (`768px` tablet board) | `0px` | **`0px`** |
| Horizontal overflow (`390px` mobile Command Center) | **63px FAIL** | **`0px` PASS** |
| Lowest WCAG text contrast / low-contrast nodes | **2.15:1 (`12–26` nodes/view)** | **`4.35:1–7.27:1` (`0` low-contrast nodes)** |
| Clipped headings/controls (`scrollWidth > clientWidth`) | `1` (`Analytics`) | **`0` across all 8 views** |
| Raw `<select>` controls embedded inside Kanban cards | **18** | **`0`** (delegated cleanly to drawer) |
| SVG data charts on Command Center | **0** (`0` curves/rects) | **6** (`Sparklines`, `BurndownAreaChart`, `StatusDonutChart`) |
| SVG data charts on Analytics | **1** (`12 rects`, `0 curves`) | **4** (`16 rects` + `16 curves/circles` across 3 idioms) |
| Command Center heading/body typography ratio | `1.50x` (`24px` / `16px`) | **`1.95x`** (`27.3px` / `14px`) |
| Mobile Command Center heading/body ratio | `1.25x` (`20px` / `16px`) | **`1.55x`** (`21.7px` / `14px`) |
| Unit tests (`vitest`) | **9 / 9 PASS** | **9 / 9 PASS** |
| Linter (`eslint` / `oxlint --deny-warnings`) | **0 err / 0 warn** | **0 err / 0 warn** |
| Traceable requirements & anchored audit | `N/A` | **`47 / 47` (`axis audit passed: true`, 22 records)** |

---

## 3. Side-by-Side Screenshot Evidence & Honest Critique

### Command Center (`1440×1000`)

| Arm A — Prompt-Only V2.1 | Arm B — AXIS V2.1 |
|---|---|
| ![Arm A command center](screenshots/arm-a/01-command-center.png) | ![Arm B command center](screenshots/arm-b/01-command-center.png) |

**Observed directly:**
- **Strengths in both**: Both render dark Linear-inspired command cockpits with clear operational hero banners, 4-up KPI metrics, focus queues, and workflow distributions.
- **Arm B advantages**: Arm B pairs each KPI card with live SVG `Sparkline` trends (`6` total SVGs vs `0` SVG charts in Arm A's Command Center), adds an interactive `BurndownAreaChart` + `StatusDonutChart`, establishes a stronger `1.95x` (`27.3px`/`14px`) hero headline scale, and avoids embedding raw `<select>` boxes in every focus queue row.

### Kanban Board (`1440×1000`)

| Arm A — Prompt-Only V2.1 | Arm B — AXIS V2.1 |
|---|---|
| ![Arm A kanban board](screenshots/arm-a/02-kanban-board.png) | ![Arm B kanban board](screenshots/arm-b/02-kanban-board.png) |

**Observed directly:**
- Arm A embeds `<select>` workflow dropdowns inside every Kanban card (`18` on board) and displays low-contrast white letters on yellow/teal avatar circles (`2.15:1`).
- Arm B keeps card faces clean (`0` embedded `<select>`s), uses dark slate high-contrast initials on Amber/Emerald avatars (fixed during Iteration 2 -> 3 visual refinement), and delegates full editing to a keyboard-accessible slide-over drawer.

### Engineering Analytics & Mobile (`390×844`)

| Arm A Analytics (`1440×1000`) | Arm B Analytics (`1440×1000`) |
|---|---|
| ![Arm A analytics](screenshots/arm-a/05-analytics.png) | ![Arm B analytics](screenshots/arm-b/05-analytics.png) |

| Arm A Mobile (`390×844` — `63px` overflow) | Arm B Mobile (`390×844` — `0px` overflow) |
|---|---|
| ![Arm A mobile](screenshots/arm-a/07-mobile-command-center.png) | ![Arm B mobile](screenshots/arm-b/07-mobile-command-center.png) |

**Observed directly:**
- On Analytics, Arm A offers richer DORA headline cards (`Median Cycle Time`, `Deployment Frequency`, `Work Mix`) with one grouped bar chart, while **Arm B renders three distinct multi-idiom SVG chart families** (`BurndownAreaChart`, `StatusDonutChart`, `ComparisonBarChart`s).
- On Mobile (`390x844`), Arm A includes a helpful sticky bottom tab bar (`Home / Tasks / Projects / Workload / Metrics`), **but overflows horizontally by `63px`**; **Arm B maintains `0px` horizontal overflow** cleanly across every mobile/tablet/desktop view.

### Before vs After Within Arm B (AXIS V2.1 Visual Refinement Loop)

| Iteration 2 (Captured Defects Found) | Iteration 4 (Verified After `NODE-DYN-001..004`) |
|---|---|
| ![Iter 2 team workload](axis-evidence/iter-2-before/08-desktop-page-team.png) | ![Iter 4 team workload](axis-evidence/iter-4-after/08-desktop-page-team.png) |

- **Iteration 2 (`iter-2-before/`)**: Measured `2.15:1` white-on-amber (`PN`) and low-contrast emerald (`MV`) avatars across 12 views, flagged 12 WCAG contrast findings, plus Command Center burndown chart upward `Today` spike.
- **Iteration 4 (`iter-4-after/`)**: Switched bright avatars to dark slate ink (`>= 4.35:1`–`7.27:1`), resolved 12/12 contrast findings, flattened the burndown spike, eliminated the favicon `404`, and unlocked `axis audit passed=true`.

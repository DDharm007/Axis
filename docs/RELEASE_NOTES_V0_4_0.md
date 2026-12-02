# AXIS v0.4.0 Release Notes — 3-Arm UI Benchmark

**Release date:** 2026-12-02
**Focus:** Evidence that the V0.3.0 UI Design Intelligence skill changes real output.

## What this release adds

This release is a benchmark measurement of the skill, not a new runtime feature. Three
independent builds of the same application — ATLAS, an engineering operations command
center — were produced with the same prompt, stack, data requirements, and Playwright
harness ([`benchmark/v3/capture.mjs`](../benchmark/v3/capture.mjs)):

| Arm | Method |
| --- | --- |
| A | One-pass prompting, no design references, no critique loop |
| B | Generic render → self-critique → fix loop, three cycles, without AXIS |
| C | Same loop, but with AXIS V0.3.0: filled design brief, quality budgets, per-route composition, 12-dimension critique |

## Measured results (real captures, 4 routes × 3 viewports)

| Metric | A | B | C |
| --- | ---: | ---: | ---: |
| Max horizontal overflow | 0 px | 0 px | **0 px** |
| Low-contrast text nodes / worst ratio | 12 / **2.62:1** | 0 / 5.02:1 | **0 / 5.18:1** |
| Distinct font families | 1 | 1 | **3** |
| Max SVG charts per view | 1 | 3 | **8** (4 idioms) |
| H1 ÷ body type scale | 1.71× | 1.86× | **3.4×** |
| Console errors | 0 | 0 | **0** |
| Functional checks | 5/5 | 5/5 | **5/5** |

Recovered from the actual `metrics.json` files and screenshots in
[`docs/benchmark/v3/`](../docs/benchmark/v3/README.md). Arm B's iteration evidence
(`iter1`, `iter2`) and Arm C's (`iter1`, `iter2`) are preserved.

## Interpretation, honestly

- This is a **single-agent process comparison**; arms differ in method, not in model.
- Metrics are proxies. Arm C's objective wins are typography diversity, chart idiom
  breadth, information architecture, and type-scale hierarchy.
- Arm A received mechanical bug repairs only (modal display bug, 54 px mobile table
  overflow, favicon 404); it received no design iteration. This is documented in the
  methodology so its functional score is not inflated.
- The contrast metric samples text nodes on knowable backgrounds (gradient/image
  backgrounds are skipped rather than mis-scored).

## Removed

- All 85 image assets under `docs/benchmark/v2/` and `docs/benchmark/v2.1/` were
  deleted so published visual evidence is not stale. Their reports, JSON results, and
  logs remain, and the README now points to the V3 evidence.

## Upgrade notes

- Workspace version: `0.4.0` (`Cargo.toml`, `Cargo.lock`).
- No runtime API changes; existing workflows are unaffected.
- Reproduce: serve each arm locally and run `capture.mjs` (commands in
  [`docs/benchmark/v3/README.md`](../docs/benchmark/v3/README.md)).

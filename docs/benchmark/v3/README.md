# V3 Three-Arm Benchmark — Prompt-Only vs. Looping vs. Looping + AXIS

Same prompt, same stack (plain HTML/CSS/JS), same Playwright harness, same three
viewports. The only variable is **method**. Everything below was captured from the real
rendered applications by [`benchmark/v3/capture.mjs`](../../../benchmark/v3/capture.mjs);
no numbers are hand-written.

- Shared prompt: [`benchmark/v3/shared-prompt.md`](../../../benchmark/v3/shared-prompt.md)
- Methodology + limitations: [`benchmark/v3/methodology.md`](../../../benchmark/v3/methodology.md)
- Arm logs: [A (one-pass)](../../../benchmark/v3/arm-a-normal/) ·
  [B (loop)](../../../benchmark/v3/arm-b-looping/iterations.md) ·
  [C (AXIS)](../../../benchmark/v3/arm-c-axis/iterations.md)

## Result summary (desktop/tablet/mobile × 4 routes)

| Metric | A — normal prompting | B — looping | C — looping + AXIS |
| --- | --- | --- | --- |
| Max horizontal overflow | 0 px | 0 px | **0 px** |
| Low-contrast text nodes | 12 (lowest **2.62:1**) | 0 (lowest 5.02:1) | **0 (lowest 5.18:1)** |
| Distinct font families | 1 (Inter) | 1 (Segoe UI) | **3 (Bahnschrift / Segoe UI / Cascadia Mono)** |
| Max SVG charts per view | 1 | 3 | **8** |
| H1 ÷ body type scale | 1.71× | 1.86× | **3.4×** |
| Console errors | 0 | 0 | **0** |
| Functional checks (create / search / status / delete / persist) | 5/5 | 5/5 | **5/5** |

Measured by `capture.mjs`; raw JSON and screenshots per arm are in this directory.

## What each arm actually contains

- **Arm A — one-pass prompting.** A competent generic SaaS dashboard: purple gradient
  brand, one Inter stack, single area chart, 12 text nodes under 4.5:1 (2.62:1 worst),
  table overflowed 54 px at 390 px until a mechanical repair. No design iteration.
- **Arm B — looping without AXIS.** Three measured cycles took it from 12 contrast
  violations to zero and from 1 to 3 chart idioms (area + donut + bars), with real fixes
  for a missing legend, truncated bar labels and semantic color misuse. Still one font
  family, one accent system, stock composition, no budget-driven work.
- **Arm C — looping + AXIS V0.3.0.** Started from a filled design brief (neo-industrial)
  with explicit type/color/chart budgets and per-route composition recipes, then ran
  three critique cycles: fixed inline title/meta collisions in the risk register,
  disambiguated the two "risk" counters, added derived portfolio-health and due-week
  panels, equalized kanban column heights, and switched roster layout. Result: 3 font
  families, 8 chart instances per view across 4 chart idioms (sparklines, incident-marked
  velocity area, radial gauges, comparison bars), 5.18:1 minimum contrast, 0 px
  overflow at 1440/768/390, and 5/5 functional checks.

## Screenshots

Command Center — desktop:

| Arm A | Arm B | Arm C |
| --- | --- | --- |
| ![Arm A](arm-a-normal/command-desktop.png) | ![Arm B](arm-b-looping/command-desktop.png) | ![Arm C](arm-c-axis/command-desktop.png) |

Command Center — mobile (390 px):

| Arm A | Arm B | Arm C |
| --- | --- | --- |
| ![Arm A mobile](arm-a-normal/command-mobile.png) | ![Arm B mobile](arm-b-looping/command-mobile.png) | ![Arm C mobile](arm-c-axis/command-mobile.png) |

Tasks board — desktop:

| Arm A | Arm B | Arm C |
| --- | --- | --- |
| ![Arm A tasks](arm-a-normal/tasks-desktop.png) | ![Arm B tasks](arm-b-looping/tasks-desktop.png) | ![Arm C tasks](arm-c-axis/tasks-desktop.png) |

Team — desktop:

| Arm A | Arm B | Arm C |
| --- | --- | --- |
| ![Arm A team](arm-a-normal/team-desktop.png) | ![Arm B team](arm-b-looping/team-desktop.png) | ![Arm C team](arm-c-axis/team-desktop.png) |

Iteration evidence for Arm B is preserved in `arm-b-looping-iter1/` and
`arm-b-looping-iter2/`; for Arm C in `arm-c-axis-iter1/` and `arm-c-axis-iter2/`.

## Reproduce

```bash
# serve each arm (three terminals)
python -m http.server 7801 --bind 127.0.0.1   # inside benchmark/v3/arm-a-normal
python -m http.server 7802 --bind 127.0.0.1   # inside benchmark/v3/arm-b-looping
python -m http.server 7803 --bind 127.0.0.1   # inside benchmark/v3/arm-c-axis

# capture (from benchmark/v3)
node capture.mjs --url http://127.0.0.1:7801 --out ../../docs/benchmark/v3 --arm arm-a-normal
node capture.mjs --url http://127.0.0.1:7802 --out ../../docs/benchmark/v3 --arm arm-b-looping
node capture.mjs --url http://127.0.0.1:7803 --out ../../docs/benchmark/v3 --arm arm-c-axis
```

## Honest reading

This is a **process** comparison by one agent, not three different models, and the
metrics are proxies for quality. Arm C's measurable wins are in typography (3 vs 1
families), chart idiom diversity (8 vs 1–3 SVGs), information architecture (ranked risk
register, portfolio health, derived due-week panels) and type-scale hierarchy (3.4× vs
1.71–1.86×). Visual taste is still a human judgment — the screenshots above exist so you
can make that call yourself.

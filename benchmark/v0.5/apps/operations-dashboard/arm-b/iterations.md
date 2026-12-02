# HARBOR CONTROL — Arm B iterations (ordinary iterative, no AXIS)

Process: build v1, view in a real browser at desktop/tablet/mobile, fix visible problems,
repeat twice, final capture. No AXIS brief, references, or checklist used.

## Cycle 0 — first build (`arm-b-iter1`)

Measured: overflow 15 px; functional 3/7 (dialog did not focus its input or close on
Escape, so the create step was blocked); console 1 error (favicon 404); 14 small touch
targets; 1 font family; 1 SVG.

Observed on screens:
- Site SLA bars rendered as empty tracks — the fill `<i>` was inline, so width/height
  were ignored.
- "Work queue6 shown" ran together because the toolbar heading was not flexed.
- Mobile table pressed the Task column into three-line wraps and split site codes
  ("DAL-" / "02").
- Header/nav generic: dark bar, four KPI cards, line chart, SLA rails, table.

## Cycle 1 — fixes after looking

- `.fill` set to `display:block`; SLA bars now show utilization and the risky site turns
  orange.
- Toolbar heading gets `flex: 1`, restoring the gap before "6 shown".
- Tables wrapped in `overflow-x: auto`; page overflow → 0.
- Dialog focuses its input, closes on Escape/Cancel, restores focus.
- Inline favicon removes the 404.

Captured as `arm-b-iter2`: overflow 0, functional 7/7, console 0. Inspection still showed
the mobile task table cramped: status text and site codes wrapping mid-token.

## Cycle 2 — fixes after looking again

- Hide the Site column at ≤600 px so ID/Task/Status/actions breathe.
- `white-space: nowrap` on status tags; chips and Edit buttons raised to 34 px.

Captured as `arm-b` (final): overflow 0, functional 7/7, console 0, contrast 4.91,
1 font family, 1 SVG, 14 small touch targets.

## What was never addressed (honest)

- Still a standard operations dashboard shell; no distinct product identity beyond navy
  and orange, single font family, one small line chart.
- Mobile is desktop-minus-a-column, not a designed composition; queue cards would be the
  real mobile pattern.
- Filters remain a single-line scrolling chip row; no empty/loading/error states beyond
  text rows; 14 controls remain under 44 px.

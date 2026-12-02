# TIDE — design brief (Arm C, AXIS V0.5.0)

Product: product analytics for a subscription platform — activation funnel, weekly retention, and scheduled reports. Analysts read this desk all day; density and calm matter more than decoration.

## Spine

Daylight analyst desk: cool paper grey-green canvas, white sheets, ink type, deep pine structure, mint used only inside data (heat bands, funnel fills). Georgia numerals give the metrics editorial weight; Consolas carries tables and deltas. No gradients, no purple, no four identical KPI cards.

## Foundations

- Colour: `--bg #f1f4f2`, `--sheet #ffffff`, `--ink #0f1d19`, `--dim #46564f`, `--line #ccd6d1`, `--line2 #9fb0a8`, `--pine #0f3d33`, `--mint #7fe3c4`, `--wash #e3f4ec`, `--alert #a4161a`, `--blueink #1d4ed8`.
- Type: Georgia 34–38px for metric values; Segoe UI 14.5px body; Consolas 10.5–12px for table headers, deltas, timecodes; H1 36px Segoe 700.
- Rhythm: 8px base, 18/20px section gaps, hairlines over shadows.

## Composition contract

- Desktop: metric ribbon as a ruled 4-column ledger strip (value, delta, 12-bar spark) — not boxed cards; below it a 1.9fr/1fr analytics canvas: activation funnel left, annotation feed right; the weekly retention heat grid spans the full width beneath.
- Tablet: ribbon 2 columns; canvas stacks; heat grid scrolls in its own container.
- Mobile: two-tier header, ribbon 2 columns, funnel rows with inline values, heat grid horizontally scrollable with sticky row labels, reports as ruled rows. Drawer nav; new-report bottom sheet.
- 320: no page overflow; ribbon single column; long report names wrap.

## Components

Funnel step bars (CSS width, mint to pine), retention heat cells with solid bands and fixed text colours (white on deep, ink on light), delta chips with arrows, report ledger rows with cadence/status, scheduled-jobs rail.

## Interaction & a11y

Segmented filter for cohorts; new-report dialog with focus trap, Escape and focus restore; created reports appear first in the ledger and persist. `aria-current`, skip link, 44px targets, visible focus, reduced motion, live status.

## Verification plan

Capture overview/retention/reports at four viewports; measure overflow, contrast, clipping, targets, console/network, functional contract; inspect every screenshot and correct before publishing.

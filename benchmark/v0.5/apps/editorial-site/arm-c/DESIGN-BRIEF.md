# BROADSIDE — design brief (Arm C, AXIS V0.5.0)

Product: an independent waterfront journal. Front page of reportage, a long-form essay, and letters to the editor that readers can write from any page.

## Spine

Newsprint broadsheet: cream stock, black rules of varying weight, one stamp red, oversized Georgia headlines, drop caps and justified-feeling measure. Structure comes from rules and columns, never cards. No images — typography carries the page.

## Foundations

- Colour: `--paper #f4efe4`, `--ink #191813`, `--dim #55524a`, `--rule #191813`, `--hair #cabf9f`, `--red #a4161a`.
- Type: Georgia for headlines (52–60px) and body (18px/1.65 measure 66ch); Segoe UI for interface, bylines and labels; Consolas for datelines and issue numbers. Kickers 10.5px caps tracking .16em.
- Rules: 3px masthead rule, 1px hairlines between story rows, double rule under the dateline.

## Composition contract

- Desktop: brand/dateline strip; lead story with kicker, 56px headline, standfirst, byline; right rail "Most read" numbered list + tide table. Below the lead, a two-column river of secondary stories separated by hairlines. Essay route: 66ch column with a TOC rail (sticky) and a pull quote rule. Letters route: letter ledger with author, place, excerpt, date, and an editor's note rail.
- Tablet: lead stacks above the rail; secondary stories 2 columns.
- Mobile: two-tier header, full-width search, 18px body, headline 38px, secondary stories as ruled rows, letters as blocks. Drawer nav. 320: no overflow; datelines wrap.
- Every route supports search filtering and a "Write a letter" primary action.

## Interaction & a11y

Letter dialog (bottom sheet on mobile) with focus trap, Escape, focus restore; submitted letters appear first in the letters ledger and persist. `aria-current`, skip link, 44px targets, visible focus (red ring), reduced motion. Sticky TOC becomes a plain list on mobile.

## Verification plan

Capture front/essay/letters at 1440×1000, 768×1024, 390×844, 320×640; measure overflow, contrast, clipping, targets, console/network, functional contract; inspect all screenshots, correct, re-capture.

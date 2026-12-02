# Content & Microcopy — Real Interfaces Need Real Content

> Fake content is a visual defect. Real, interconnected data and clear microcopy make an interface believable and testable.

## Real Data

- Seed **realistic, interconnected** records (e.g., projects that own tasks assigned to real-looking people), not isolated rows.
- Compute displayed values from the data (counts, totals, progress, deltas) — never hard-code numbers that contradict the data.
- Use believable names, dates, amounts, and statuses; avoid "User 1", "Item A", "lorem ipsum", "test test".
- Provide enough volume to test density (tens of rows/items), plus edge cases (long titles, empty groups).

## Labels & Actions

- Use the product's real vocabulary (the nouns the audience uses), consistently.
- Buttons describe the action ("Create project", "Assign to…"), not generic "Submit"/"OK".
- One primary action per screen; secondary actions visually quieter.
- Destructive actions are explicit and guarded ("Delete project" + confirmation).

## Empty States

- Say what is empty, why, and the next step.
- Include a primary action to create/populate.
- Never leave a blank panel with no explanation.

## Loading States

- Skeletons that match the final layout for content regions.
- Short, specific labels for actions ("Saving…", "Publishing…").
- Prevent double-submit; show pending state (`aria-busy`).

## Error States

- Field errors: what is wrong and how to fix it, next to the field.
- Page/async errors: what failed, a recovery action, and a retry.
- Never expose raw stack traces or codes to end users; log them instead.

## Numbers, Dates, Units

- Format consistently: tabular numerals in tables; locale-appropriate dates; clear units.
- Align units with values; right-align numeric table columns.
- Show relative time ("2h ago") with an absolute on hover where useful.

## Tone

- Match the product's personality and audience: precise for ops, warm for consumer, terse for dev tools.
- Keep it concise; avoid filler. Clarity beats cleverness in UI chrome.
- Stay consistent — do not mix casual and formal voice within one product.

## Accessibility of Content

- Meaningful link text (not "click here").
- Alt text for meaningful images; `alt=""` for decorative.
- Do not encode information only in images of text.
- Keep error/status messages reachable by screen readers (`aria-live`).

## Test Data Integrity

- After building, verify the displayed numbers match the underlying data and that edits persist.
- Confirm empty/loading/error paths actually render (trigger them).
- Confirm no leftover placeholder tokens (`TODO`, `lorem`, `example.com`) in the shipped UI.

## Anti-Patterns

- Lorem ipsum, fake names, dead links, placeholder pages.
- Hard-coded metrics that disagree with the data.
- Generic button labels that hide the action.
- Missing empty/loading/error states.
- Raw technical errors shown to users.

## Checklist

- [ ] Data is realistic, interconnected, and drives displayed values.
- [ ] Labels and actions use real product vocabulary.
- [ ] Empty, loading, and error states are written and reachable.
- [ ] Numbers/dates/units are consistently formatted.
- [ ] No placeholder tokens remain in the UI.

# NOCTURNE — design brief (Arm C, AXIS V0.5.0)

Product: a small visual studio for building film sequences — a moodboard of frames, an ordered sequence with timecodes, and a studio page for palettes, crew and export.

## Spine

Night studio: flat aubergine-black surfaces, warm paper ink, coral cue-light accents, roman-numeral title cards as frame art. Expressive but disciplined: Georgia italics for frame titles, Segoe UI for structure, Consolas timecodes. No photography, no gradients, no rounded dashboard cards.

## Foundations

- Colour: `--bg #171117`, `--panel #201821`, `--line #3a2e3a`, `--ink #f3ebe4`, `--dim #b4a3ae`, `--coral #ff7a55`, `--coral-soft #ffb59f`, `--cream #efe2d4`, `--teal #7fd6c2` used only for approved states.
- Type: Georgia 20–34px (frame titles, roman numerals), Segoe UI 14.5px body, Consolas 11–12px timecodes and labels. H1 40px/1.05.
- Motion: one 120ms fade on board load; all motion removed under reduced-motion.

## Composition contract

- Desktop: three-part board — left column of frame "plates" on a 3-column grid with an index rail at top (counts + filter chips), a right-hand slate panel for the selected moodboard (project facts, palette strip). Sequence route uses a filmstrip table with timecodes and per-frame controls. Studio uses two columns: palette bench and crew/export rail.
- Tablet: board 2 columns, slate below; sequence keeps timecode columns.
- Mobile: two-tier header (brand + burger, full search), 2-column frame grid with captions, sequence rows become cards with timecode + title + move controls ≥44px; drawer nav; add-frame bottom sheet with focus trap.
- 320: frames drop to 1 column so roman numerals and titles never truncate.

## Components

Frame plate: flat colour field, roman numeral, title, scene label, duration. Move up/down buttons for sequence. Palette swatches with names and hex. Filter chips. Status ribbon for "saved to localStorage".

## Interaction & a11y

Dialog focus trap + Escape + focus restore; create frame prepends to board and appended to sequence; localStorage persistence; visible focus; `aria-current`; 44px targets; reduced motion.

## Verification plan

Capture board/sequence/studio at 1440×1000, 768×1024, 390×844, 320×640; measure overflow, contrast, clipped nodes, targets, console/network, functional contract; inspect and correct, then re-capture.

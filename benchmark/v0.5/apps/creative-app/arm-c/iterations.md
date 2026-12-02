# NOCTURNE — Arm C (AXIS V0.5.0) — build + inspection log

Design spine: night studio — flat aubergine surfaces, coral cue light, roman-numeral title cards as frame art, Georgia italics against Consolas timecodes. Board plates, filmstrip sequence with move controls, palette bench studio. No gradients, no rounded dashboard cards.

## Cycle 1 — first capture

Overflow 0, functional 7/7, console 0, but contrast floor 1.08 with 24 low-contrast nodes.

Inspection and a DOM probe found the cause: each frame's colour field inherited the light body colour while carrying a light background, so the field itself (not the numeral inside) failed the ratio check. The slate and plum fields also sat too close in luminance to the dark numerals (4.42).

## Cycle 2 — corrections

- The field now declares an explicit colour alongside its background, matching the numeral ink it already rendered with.
- Slate (`#5b7f96`) and plum (`#8f6f8f`) fields were lightened to `#7fa3bd` / `#b492b2` so dark numerals clear 4.5:1.

## Final measured state

| metric | value |
| --- | --- |
| overflow 1440/768/390/320 | 0 / 0 / 0 / 0 |
| contrast floor | 7.07 (0 low nodes) |
| h1/body ratio | 2.9 |
| font families | 2 |
| svg per view | 0 |
| clipped nodes | 0 |
| small touch targets | 0 |
| functional | 7/7 |
| console / request errors | 0 / 0 |

## Honest weaknesses

- Frame duration sits tight against long titles on the board; very long titles would collide without a truncation rule.
- Studio and sequence routes end well above the fold on desktop, leaving large empty regions.
- Sequence reorder has no drag interaction; only the ↑/↓ buttons move frames.

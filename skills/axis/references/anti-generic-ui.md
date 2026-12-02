# Anti-Generic UI — Rules to Avoid AI-Generated Clichés

> Mandatory reference. Read before building any frontend. A good interface should not look like an auto-generated template.

These patterns are not universally forbidden — but each must earn its place through a clear design purpose. When in doubt, omit it and make a product-specific decision instead.

## The Cliché Catalog

1. **Generic four-statistic-card dashboard** — the default KPIs row. Use it only if four top-line metrics are genuinely the primary content.
2. **Purple gradient backgrounds** with no rationale — pick a palette that fits the product's identity.
3. **Excessive rounded containers** — every box a pill/roundrect, flattening hierarchy.
4. **Random glassmorphism** — translucency with no layering logic or contrast plan.
5. **Unnecessary glowing borders** — glow used as decoration rather than state.
6. **Decorative charts without real data** — fake sparklines/bars that convey nothing.
7. **Generic hero sections** — headline + subtext + two buttons + floating illustration, brandless.
8. **Repetitive cards on every page** — the same card grid applied to unlike content.
9. **Arbitrary floating elements** — decorative blobs/chips with no function.
10. **Inconsistent spacing** — mixed paddings that make the layout look broken.
11. **Random icon combinations** — mismatched icon sets and weights.
12. **Unnecessary animation** — motion with no state or usability purpose.
13. **Excessive empty areas** — emptiness used to look "clean" while hiding missing content.
14. **Poor typography hierarchy** — one size, one weight, no scale.
15. **Template-like page composition** — sections stacked without editorial intent.
16. **Repeated identical page layouts** — every route the same shell and structure.
17. **Fake content** — lorem ipsum, "User 1", placeholder rows, dead links.
18. **Nonfunctional interactive elements** — buttons/toggles/charts that do nothing.

## The Positive Rules

- **Product-first decisions.** Layout, density, and components follow the actual workflow (see [design-intelligence.md](design-intelligence.md)).
- **One clear hierarchy per screen.** A dominant primary action; everything else clearly subordinate.
- **Real data.** Seed realistic, interconnected content; compute real values; show real empty/error states.
- **Distinctive composition.** Vary structure by content: lists aren't cards aren't tables aren't editors.
- **Every control works.** No decorative affordances. If it looks interactive, it is.
- **Consistent systems.** One spacing scale, one type scale, one color token set, one icon set.
- **Purposeful motion.** Motion communicates state or improves usability only.
- **Contrast and legibility first.** Sophistication never sacrifices readability.

## Triage Heuristic

For any risky pattern, ask:

1. **Does it serve a function** (hierarchy, comprehension, action, feedback)?
2. **Is it specific to this product**, or could it belong to any app?
3. **Is it consistent** with the rest of the system?
4. **Would removing it lose information or usability?** If not, remove it.

If a pattern survives all four, it is allowed. If it fails any, replace it with a product-specific decision.

## What "Distinctive" Means

Distinctiveness is not novelty for its own sake. It comes from:

- A coherent design language applied with discipline (see [design-language-selection.md](design-language-selection.md)).
- Composition that reflects real content relationships.
- Typography and spacing that read as intentional.
- Content and data that feel real and product-specific.

## Examples of Good Replacements

- Instead of four generic stat cards → a purpose-built summary that matches the workflow (e.g., a burndown + workload strip for engineering ops).
- Instead of a generic hero → an editorial opening that states the product's actual value with real proof (data, product UI).
- Instead of card grids everywhere → a table for records, a list for feeds, a canvas for creative work.
- Instead of decorative charts → visualizations that answer a specific question with real data.

## Checklist

- [ ] No cliché used without a stated purpose.
- [ ] Each screen has a clear hierarchy and primary action.
- [ ] Content and data are real and product-specific.
- [ ] Every interactive element functions.
- [ ] One consistent system across type, space, color, icons.
- [ ] The result does not look like a generic template.

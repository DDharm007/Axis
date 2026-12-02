# AXIS V0.3.0 — Release Notes

**Release date:** 2026-12-02
**Theme:** UI Design Intelligence for the existing AXIS skill.

## Highlights

AXIS V0.3.0 upgrades the existing skill so supported coding agents produce frontend interfaces that look deliberately designed rather than generically AI-generated. It is a **guidance layer within the existing skill** — not a new app, UI builder, design editor, framework, or autonomous agent. The AXIS runtime, requirement traceability, and host integrations are preserved.

## What's New

### Skill: UI Design Intelligence
- A concise, progressive-disclosure **UI Design Intelligence** section in `skills/axis/SKILL.md`, with an on-demand routing table and a mandatory anti-generic rule.
- A reference library under `skills/axis/references/` with explicit loading rules.

### Eight design languages
Skeuomorphism · Glassmorphism · Liquid Glass · Brutalism · Minimalism · Neo-Industrial · Swiss/Editorial · Retro-Futurism. Each reference covers philosophy, visual characteristics, typography, color, layout, surfaces, components, interaction/states, motion, responsive behavior, accessibility, implementation guidance, common mistakes, and a checklist.

### Foundational and process references
- Decide: `design-intelligence`, `design-language-selection`, `existing-project-awareness`.
- Systems: `typography`, `color-systems`, `spacing-and-layout`.
- Compose: `component-design`, `product-ui-patterns`, `anti-generic-ui`.
- Behave well: `micro-interactions`, `responsive-design`, `accessibility`.
- Execute and inspect: `implementation-workflow` (15 steps), `visual-quality-checklist` (aligned to `axis verify-visual`'s 12 dimensions).

### Tooling and docs
- `scripts/validate_skill.mjs` validates frontmatter, reference resolution, orphan references, and each design-language section contract (Node built-ins only).
- Adapter guidance updated for Claude Code, Codex, Antigravity, and Cursor.
- New `docs/UI_DESIGN_INTELLIGENCE.md`; installation, quickstart, architecture, and contributing docs updated.

## Changed
- `SKILL.md` and adapter metadata now reflect UI Design Intelligence.
- Workspace version bumped `0.2.1` → `0.3.0` (`Cargo.toml` + `Cargo.lock`).

## Validation Status (Honest)
- Structural validation passes: `node scripts/validate_skill.mjs` reports a consistent `SKILL.md`, a fully-resolved reference index, and all design-language contracts satisfied.
- **Not claimed:** completed end-to-end rendered builds/screenshots for each design language. Those per-language application tests are planned follow-up work; no fabricated screenshots or results are included. The inspection path they will use (`axis verify-visual` + the visual-quality checklist) already exists and is exercised by the V2.1 benchmark in `docs/benchmark/v2.1/`.

## Upgrade Notes
- No runtime/CLI breaking changes. Existing `.axis` state and host adapters remain compatible.
- Optional: run `node scripts/validate_skill.mjs` after modifying skill references.

## See Also
- [UI Design Intelligence guide](UI_DESIGN_INTELLIGENCE.md)
- [Reference index](../skills/axis/references/README.md)
- [Changelog](../CHANGELOG.md)

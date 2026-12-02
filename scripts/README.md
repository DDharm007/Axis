# AXIS Scripts

Node.js utilities used by AXIS verification and maintenance. All run with plain `node` (no install step).

## `validate_skill.mjs`

Validates the AXIS skill and its UI Design Intelligence reference library:

- Parses `skills/axis/SKILL.md` frontmatter (`name`, `description`) and checks required UI sections.
- Ensures every reference cited from `SKILL.md` or `references/README.md` exists, and flags orphan reference files.
- Checks each design-language reference against the per-language contract (required headings + `Surfaces` / `Interaction` / `Checklist` sections).
- Emits warnings for unusually short references and an oversized `SKILL.md`.

```bash
node scripts/validate_skill.mjs
# Exit 0 = valid, exit 1 = structural errors
```

## `browser_probe.mjs`

Headless-browser probe used by `axis verify-visual` / `axis verify-browser` to capture multi-route, multi-viewport screenshots and collect DOM/CSS visual telemetry (contrast, overflow, clipping, heading/body ratio, chart geometry, console/network errors). Driven by the CLI; not run directly during normal development.

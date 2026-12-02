---
name: axis
description: AXIS graph-guided execution, UI design intelligence, scope guardrails, and fresh verification gates for Claude Code.
---

# AXIS for Claude Code

Use the universal AXIS lifecycle (`axis run`, `axis task next`, `axis verify`, `axis audit`) alongside `.claude/settings.json` hooks (`axis hook --host claude pre-tool|post-tool|stop`). Blocked actions exit with code `2` and return structured diagnostics on `stderr`.

For frontend work, follow the UI Design Intelligence guidance in `skills/axis/SKILL.md`. Load references on demand — `design-intelligence.md`, `design-language-selection.md`, the chosen language reference, and always `anti-generic-ui.md` — and run `visual-quality-checklist.md` before claiming completion.

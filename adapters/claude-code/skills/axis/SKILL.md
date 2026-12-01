---
name: axis
description: AXIS graph-guided execution, scope guardrails, and fresh verification gates for Claude Code.
---

# AXIS for Claude Code

Use the universal AXIS lifecycle (`axis run`, `axis task next`, `axis verify`, `axis audit`) alongside `.claude/settings.json` hooks (`axis hook --host claude pre-tool|post-tool|stop`). Blocked actions exit with code `2` and return structured diagnostics on `stderr`.

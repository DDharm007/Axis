# AXIS Claude Code Adapter

- Merge `settings.json` into `.claude/settings.json` or `~/.claude/settings.json` with `axis` on `PATH`.
- Place `CLAUDE.md` at your project root and `skills/axis/SKILL.md` under `.claude/skills/axis/SKILL.md`.
- `PreToolUse` blocks unsafe shell commands, boundary escapes, and unread existing file edits with exit code `2`.
- `PostToolUse` tracks reads and invalidates stale evidence whenever files change.
- `Stop` invokes `axis audit` unless `stop_hook_active` indicates an active continuation loop.
- **UI Design Intelligence (V0.3.0):** for frontend tasks, the skill loads design references on demand (design language, typography, components, anti-generic rules) and inspects the rendered result before completion.

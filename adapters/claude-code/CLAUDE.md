# CLAUDE.md (AXIS Integration for Claude Code)

- Preserve user instructions verbatim (`axis run --prompt "..."`).
- Inspect code and project context before mutating (`axis inspect .`).
- Execute graph nodes in dependency order (`axis task next`, `axis task start`, `axis task complete`).
- Verify changes through owned validators (`axis verify -- ...`) and pass `axis audit` before reporting completion.
- Do not repeat identical failed commands; capture failures and diagnosis deltas via `axis recover`.

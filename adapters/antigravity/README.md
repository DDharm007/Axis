# AXIS Antigravity Plugin Adapter

This directory follows Antigravity's native plugin structure (`plugin.json`, root-level `hooks.json`, `rules/AGENTS.md`, `skills/axis/SKILL.md`, and specialized agent role briefs in `agents/`).

## Installation

1. Build and install `axis` onto `PATH`:
   ```bash
   cargo install --path crates/axis-cli
   ```
2. Stage into a workspace `.agents/plugins/axis/` or global `~/.agents/plugins/axis/` plugin directory.
3. Verify host discovery via `axis doctor`.

## Hook Lifecycle Coverage

- `SessionStart`: Injects active run phase, planning mode, and ready-node summary (`axis hook --host antigravity session-start`).
- `PreToolUse`: Enforces read-only mode locks, canonical workspace boundaries, forbidden/allowed scopes, read-before-write, and quote-aware shell safety (`axis hook --host antigravity pre-tool`).
- `PostToolUse`: Tracks canonical file reads (`file_read` observations), invalidates fresh verification evidence on source mutations, and logs tool failures for retry deduplication (`axis hook --host antigravity post-tool`).
- `PostInvocation`: Surfaces verification reminders if blockers remain.
- `Stop`: Runs `run_completion_audit` and blocks premature exit while honoring `continuationActive`, `USER_CANCELED`, and terminal errors so loops never hang.

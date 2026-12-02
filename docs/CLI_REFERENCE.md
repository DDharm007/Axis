# AXIS CLI Reference (`v0.2.1`)

Global flag: `--json` prints structured machine-readable JSON output for supported commands.

## Initialization & Diagnostics

- `axis --version`: Print AXIS binary version (`0.2.1`).
- `axis doctor [--repo <path>]`: Inspect external tool availability (`git`, `cargo`, `node`, `npm`, `python3`, `pytest`, `go`, `dotnet`), workspace `.axis/` state, SQLite store, anchor directory, and host CLI probes (`claude`, `codex`, `opencode`, `agy`, `cursor`).
- `axis init [--repo <path>] [--budget eco|balanced|deep|team]`: Create `<repo>/.axis/config.json` and initialize SQLite WAL storage at `<repo>/.axis/axis.db`.

## Prompt, Requirements & Repository Intelligence

- `axis inspect [path] [--incremental]`: Discover languages (`Rust`, `TypeScript`, `JavaScript`, `Python`, `Go`, `Java`, `C`, `C++`, `C#`), package managers, frameworks, entry points, tests, project instructions, and git state. `--incremental` uses SQLite file-hash caching to skip unchanged files.
- `axis analyze --repo <path> (--prompt <text> | --prompt-file <file>)`: Preserve verbatim prompt SHA-256, extract explicit/implicit `REQ-NNN` clauses, link dependencies, detect ambiguities and conflicts, and recommend planning depth.
- `axis plan [--repo <path>] [--requirements <n>] [--ambiguities <n>] [--conflicts <n>] [--fanout <n>] [--security] [--destructive] [--architectural] [--read-only] [--repeated-failures <n>]`: Inspect deterministic planning mode selection (`DIRECT`, `COMPACT`, `DEEP`, `REPLAN`) and reason codes.

## Graph Compilation & Execution

- `axis run [--repo <path>] (--prompt <text> | --prompt-file <file>) [--mode <mode>] [--allowed-scope <scope>...] [--forbidden-scope <scope>...]`: Start a persisted run, compile all five graph dimensions plus V2 `ApplicationArchitecture` and `DesignContract`, and advance to `PLAN`.
- `axis architecture [--repo <path>] [--run-id <id>] [--out <file>]`: Inspect or export synthesized V2 Prompt Intelligence, `ApplicationArchitecture`, and `DesignContract` (`PageContract`s, routes, breakpoints).
- `axis approve [--repo <path>] [--run-id <id>] [--node-id <nid>] [--note <text>]`: Explicitly resolve blocked `NODE-HUMAN-APPROVAL` ambiguity/conflict gates and unlock downstream nodes.
- `axis graph validate [--repo <path>] [--run-id <id>]`: Validate DAG acyclicity, requirement coverage, zero silent drops, and `Completed != Verified` invariants.
- `axis graph show [--repo <path>] [--run-id <id>] [--format ascii|mermaid|json]`: Render the unified execution graph.
- `axis graph evolve [--repo <path>] [--run-id <id>] --target-node <nid> --title <title> --reason <why> [--scope <path>...]`: Insert a `DYNAMIC` prerequisite node, recompute acyclicity, bump graph version, and mark stale prior evidence.
- `axis task next [--repo <path>] [--run-id <id>]`: Fetch the next dependency-ready `TaskContract`.
- `axis task start [--repo <path>] [--run-id <id>] (--node-id <nid> | --all-ready)`: Transition ready node(s) to `RUNNING` and record checkpoints.
- `axis task brief [--repo <path>] [--run-id <id>] [--node-id <nid>] [--all-ready]`: Emit a focused execution brief (linked requirements, page quality contracts, component specifications, prohibited anti-patterns, and acceptance rules).
- `axis task complete [--repo <path>] [--run-id <id>] (--node-id <nid> | --all-running) [--summary <text>] [--changed <path>...]`: Transition running node(s) to `COMPLETED` (never auto-`VERIFIED`), invalidating stale evidence when files changed.
- `axis verify-browser [--repo <path>] [--run-id <id>] --url <url> [--script <path>] [--screenshots-dir <dir>] [--out <file>] [--timeout-secs <n>]`: Execute headless browser & visual contract verification across `PageContract`s and viewports (`VERIF-BROWSER` / `VERIF-VISUAL`).
- `axis verify-visual [--repo <path>] [--run-id <id>] --url <url> [--script <path>] [--iterations-dir <dir>] [--max-iterations <n>] [--no-spawn-tasks] [--timeout-secs <n>]`: Execute multi-route Desktop/Tablet/Mobile visual capture, evaluate 12 visual dimensions, preserve per-iteration screenshots, spawn `NODE-DYN-*` corrective tasks when Critical/Major findings appear, and record hash-linked `VERIF-VISUAL` evidence.
- `axis recover [--repo <path>] [--run-id <id>] --node-id <nid> --action <cmd> --error <msg> [--path <p>...] [--diagnosis <text>] [--strategy <text>] [--context <text>]`: Diagnose runtime failures, block identical retries lacking a meaningful `RetryDelta`, and adapt the graph.

## Security, Verification, Multi-Agent & Benchmarks

- `axis guard [--repo <path>] --tool <name> [--args-json <json>] [--mode <mode>] [--allowed-scope <p>...] [--forbidden-scope <p>...]`: Evaluate a single tool call against mode lock, canonical workspace boundary, scopes, shell safety, and duplicate failure state.
- `axis hook --host <antigravity|claude|codex|cursor> <session-start|pre-tool|post-tool|post-invocation|stop> [--repo <path>] [--mode <mode>]`: Read host lifecycle JSON from `stdin` and output host-native decision JSON + exit code (`0` allow/ask/Antigravity, `2` block for Claude/Codex/Cursor).
- `axis verify [--repo <path>] [--run-id <id>] [--verif-id <vid>] [--validator-id <name>] [--node-id <nid>] [--timeout-secs <n>] -- <argv...>`: Execute validator via direct argv, check pre/post workspace tree SHA-256 invariance, redact secrets, and append hash-linked + externally anchored `EvidenceRecord`.
- `axis evidence [--repo <path>] [--run-id <id>] [--verify-chain]`: Inspect recorded evidence and verify chain + external anchor integrity.
- `axis audit [--repo <path>] [--run-id <id>]`: Evaluate full completion gate (coverage, freshness, chain anchor, unresolved failures, conflicts). Exits `1` when blocked.
- `axis delegate [--repo <path>] [--run-id <id>] --node-id <nid> [--agent-id <id>] [--mode <mode>] [--allowed-scope <p>...] [--req-id <id>...] [--host-parallel] [--token-budget <n>] [--worktree-dir <dir>] [--git-ref <ref>]`: Issue bounded child delegation contract, acquire SQLite `agent_locks`, and optionally spin up a git worktree.
- `axis worktree <create|remove|release-locks> ...`: Create/remove git worktrees or release SQLite locks.
- `axis benchmark [--suite deterministic|arms] [--tasks-dir <dir>] [--worktree] [--out <file>]`: Run deterministic 30-task verification corpus or inspect live multi-arm runner status.
- `axis status [--repo <path>] [--run-id <id>]` and `axis report [--repo <path>] [--run-id <id>]`: Display run telemetry and traceability report.

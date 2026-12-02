# AXIS Host Compatibility & Enforcement Matrix

AXIS distinguishes **deterministic runtime guarantees** inside `.axis/` and `axis` CLI commands from **host-specific mechanical interception**. Where a host does not expose pre-tool hooks, AXIS discloses that boundary honestly as advisory skill/rule guidance.

| Capability | Antigravity Plugin | OpenAI Codex CLI | Claude Code | Cursor IDE | Standalone CLI |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Prompt preservation & `REQ-NNN` graph | VERIFIED | TESTED (via CLI) | TESTED (via CLI) | TESTED (via CLI) | VERIFIED |
| Quote-aware `PreToolUse` / `beforeShellExecution` | TESTED (fixture JSON) | TESTED (fixture JSON, exit 2) | TESTED (fixture JSON, exit 2) | TESTED (fixture JSON, exit 2) | VERIFIED (`axis guard`) |
| Canonical read-before-write via `PostToolUse` | TESTED (fixture JSON) | TESTED (fixture JSON) | TESTED (fixture JSON) | PARTIAL (`afterFileEdit` writes only; reads require `postToolUse`) | VERIFIED |
| Auto-invalidation of fresh evidence on edit | TESTED (fixture JSON) | TESTED (fixture JSON) | TESTED (fixture JSON) | TESTED (fixture JSON) | VERIFIED (`axis verify` / `task complete`) |
| `Stop` gate audit check + loop prevention (`continuationActive`) | TESTED (fixture JSON) | TESTED (fixture JSON) | TESTED (fixture JSON) | TESTED (fixture JSON) | VERIFIED (`axis audit`) |
| Owned subprocess verification & anchor ledger | VERIFIED (`axis verify`) | VERIFIED (`axis verify`) | VERIFIED (`axis verify`) | VERIFIED (`axis verify`) | VERIFIED |
| Live interactive host IDE session end-to-end | PARTIAL (live host loop pending user session staging) | NOT VERIFIED (`codex` CLI absent) | NOT VERIFIED (`claude` CLI absent) | PARTIAL (`cursor.cmd` installed; GUI session not driven) | VERIFIED |

## Classification Key

- **VERIFIED**: Compiled and executed end-to-end against real binaries, SQLite databases, filesystems, and assertions in CI/workspace test runs.
- **TESTED (fixture JSON)**: Exercised directly against `axis hook --host <host>` using host-documented stdin/stdout JSON payloads and exit codes (`0` / `2`).
- **PARTIAL**: Supported with documented scope limits or unexercised GUI/host loop surfaces.
- **NOT VERIFIED**: External host binary not available in the local test environment; adapters align with documented schemas without claiming live host runs.

## UI Mode Status (V0.5.0)

The UI Design Intelligence mode is complete as of V0.5.0 and is **maintenance-only** afterwards. In every host, the final design-quality checklist and the verify-then-correct protocol are delivered as skill/rule guidance (advisory), while `axis verify-visual` and the completion audit remain the deterministic backend where available. The V0.5 benchmark was captured with system Edge through `benchmark/v0.5/capture.mjs`; it does not claim live GUI runs in Codex or Claude Code.


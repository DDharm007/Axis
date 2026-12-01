---
name: axis
description: Graph-guided, requirement-traceable, adaptive coding-agent execution system. Use when planning, implementing, verifying, recovering, or delegating non-trivial repository changes under traceable requirements, strict scope bounds, and fresh evidence gates.
---

# AXIS — Adaptive Execution & Verification System

AXIS separates **host LLM reasoning and tool editing** from **deterministic runtime authority** (`axis` CLI + SQLite graph/evidence ledger). Never confuse editing files (`COMPLETED`) with fresh verification (`VERIFIED`).

## Core Execution Lifecycle

```text
PROMPT -> ANALYZE -> REQUIREMENTS -> GRAPH -> PLAN -> EXECUTE -> OBSERVE -> EVALUATE -> ADAPT -> VERIFY -> REPORT
```

1. **Preserve the User Prompt Verbatim**: Start runs with `axis init` and `axis run --prompt-file <file>` (or `--prompt "..."`). Every sentence is assigned a stable `REQ-NNN` identifier with exact source byte/line spans and zero silent drops.
2. **Ground Before Mutating**: Run `axis inspect .` (or `axis inspect . --incremental`) and inspect target files, callers, tests, and instruction files before proposing or applying edits.
3. **Follow Dependency Order**: Pull ready work contracts via `axis task next`, transition to `RUNNING` via `axis task start --node-id <ID>`, and record `COMPLETED` via `axis task complete --node-id <ID> --changed <file>`.
4. **Enforce Strict Scope & Mode**: Honor declared `allowed_scope` and deny-wins `forbidden_scope`. Never bypass read-only `plan`/`review` mode or edit unread existing files.
5. **Diagnose Before Retrying**: When a command, build, or test fails, capture the observation with `axis recover --node-id <ID> --action <cmd> --error "<msg>"`. Supply a non-empty diagnosis and changed strategy (`--diagnosis`, `--strategy`, etc.) before repeating any action; identical failed retries are blocked.
6. **Verify Independently & Check Freshness**: Run owned validators with `axis verify --run-id <ID> -- <argv...>`. Editing any source file invalidates prior `FRESH` evidence and demotes `VERIFIED` nodes back to `COMPLETED`.
7. **Pass Completion Audit Before Reporting**: Run `axis audit --run-id <ID>` and `axis evidence --run-id <ID> --verify-chain` before claiming completion. Disclose any unverified checks, host limitations, or blocked requirements honestly.

## Detailed References

- Lifecycle & planning modes (`DIRECT` / `COMPACT` / `DEEP` / `REPLAN`): [references/lifecycle.md](references/lifecycle.md)
- Five-dimension unified graph (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`): [references/graph-model.md](references/graph-model.md)
- Evidence chain, freshness & completion gates: [references/verification.md](references/verification.md)
- Failure fingerprinting, retry differentiation & graph evolution: [references/recovery.md](references/recovery.md)

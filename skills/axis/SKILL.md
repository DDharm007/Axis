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

1. **Preserve & Decompose Every Requirement**: Run `axis init`, `axis analyze --prompt-file <file>`, and `axis run --prompt-file <file>`. Every instruction gets a stable `REQ-NNN` identifier with exact source spans and zero silent drops.
2. **Resolve Ambiguity / Approval Gates Explicitly**: If AXIS flags `NODE-HUMAN-APPROVAL` (`BLOCKED`), never invent silent assumptions or bypass it — resolve explicitly with `axis approve --node-id NODE-HUMAN-APPROVAL --note "<clarified decision>"` before editing.
3. **Ground Before Mutating**: Run `axis inspect . --incremental` and inspect target files, configs, and instruction files before modifying code.
4. **Drive Dependency Graph Without Dropping Edge Cases**: Start ready tasks via `axis task next` / `axis task start` (`--all-ready` for parallel tracks), and satisfy *all* implicit & edge-case requirements (invalid/corrupted data recovery, accidental data-loss prevention, keyboard navigation/shortcuts/focus handling, empty/loading/error states).
5. **Enforce Mandatory Automated Test & Runtime Verification**:
   - Write real automated unit tests (`vitest`, `cargo test`, `pytest`, etc.) covering core domain logic, persistence boundaries, filtering/sorting, and invalid inputs.
   - Zero-warning lint (`oxlint` / `clippy`) + strict typecheck (`tsc --noEmit`) + production build (`npm run build`).
   - Run live runtime/asset health verification (no 404 assets such as missing favicons, no uncaught console errors) via `axis verify`.
6. **Diagnose Before Retrying**: When any build, lint, test, or runtime check fails, log and diagnose with `axis recover --node-id <ID> --action <cmd> --error "<msg>" --diagnosis "<root cause>" --strategy "<fix>"`. Identical failed retries without a concrete delta are blocked.
7. **Pass Final Evidence-Backed Completion Audit**: Complete all running tasks (`axis task complete`), run `axis verify --run-id <ID> -- <validators...>`, and pass `axis audit --run-id <ID>` (`passed: true`) + `axis evidence --run-id <ID> --verify-chain` (`valid: true, anchor_matched: true`).

## Detailed References

- Lifecycle & planning modes (`DIRECT` / `COMPACT` / `DEEP` / `REPLAN`): [references/lifecycle.md](references/lifecycle.md)
- Five-dimension unified graph (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`): [references/graph-model.md](references/graph-model.md)
- Evidence chain, freshness & completion gates: [references/verification.md](references/verification.md)
- Failure fingerprinting, retry differentiation & graph evolution: [references/recovery.md](references/recovery.md)

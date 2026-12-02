# AXIS Verification, Evidence Chain & Freshness

## Owned Validator Execution

`axis verify -- <argv...>` executes validators via direct `tokio::process::Command` argv invocation (`shell = false` — no host shell interpolation):
- Captures workspace file SHA-256 hashes before and after execution across both Git repositories and plain non-Git directories (`SKIP_DIRS`: `.git`, `.axis`, `target`, `node_modules`, `dist`, `.vite`, `__pycache__`, `.venv`, `venv`, plus `*.tsbuildinfo`).
- Automatically resolves Windows `.cmd` validator wrappers (such as `npm` / `npx`) while keeping direct argv execution (`shell = false`).
- Supports independent live headless-browser + visual contract checking via `axis verify-browser`, verifying `PageContract` reachability, non-empty page depth, responsive overflow (`1440px`, `768px`, `390px`), console errors, and HTTP 4xx/5xx asset failures.
- If source files mutate *while* the validator runs, marks the verdict `Invalidated` immediately.
- Enforces execution timeouts (`--timeout-secs`) and redacts common secret patterns (`Authorization: Bearer ...`, `ghp_...`, `API_KEY=...`, PEM private keys) before persisting logs.
- Missing executables record `EvidenceVerdict::Unavailable` (never `"pass"` or skipped-as-pass).

## Tamper-Evident Chained & Anchored Ledger

Every `EvidenceRecord` is stored across three layers:
1. SQLite table `evidence_records`
2. Append-only workspace file `.axis/runs/<run_id>/evidence.jsonl` where each entry commits `prev_hash` + `record_hash` (`sha256_canonical`)
3. External user-local anchor `~/.axis/anchors/<run_id>.anchor.json` (configurable via `anchor_dir`) outside the workspace tree

Truncating, rewriting, or deleting `evidence.jsonl` inside the workspace causes `axis evidence --verify-chain` and `axis audit` to detect chain divergence against the external anchor immediately.

## Freshness Invalidation & Audit Gate

Passing a validator binds `EvidenceRecord.tree_snapshot_sha256` and `graph_version`. If any workspace source file changes later (detected by `PostToolUse`, `task complete --changed`, `graph evolve`, or live snapshot comparison during `axis audit`), `VerificationNode` freshness degrades to `STALE`, `VERIFIED` nodes demote back to `COMPLETED`, and completion audit blocks until a new validator passes on the updated tree.

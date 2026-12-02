# AXIS Verification, Ledger & Freshness Gates

## Evidence Integrity

- Every `axis verify` execution hashes all non-ignored workspace files before and after execution (supporting both Git repositories and non-Git directories).
- Any workspace mutation occurring *during* a validator run invalidates the verdict immediately.
- Evidence is written atomically across:
  1. SQLite (`evidence_records`)
  2. Append-only JSONL ledger (`.axis/runs/<run_id>/evidence.jsonl`), chained via `prev_hash -> record_hash` (SHA-256 canonical JSON)
  3. External user-local anchor (`~/.axis/anchors/<run_id>.anchor.json`) outside the workspace root so workspace-confined tampering or truncation is detected cleanly.

## Audit Blockers

`axis audit` blocks completion if any of the following hold:
- Evidence chain verification or external anchor check fails
- Any required `VerificationNode` is `MISSING`, `FAILED`, `UNAVAILABLE`, `TIMED_OUT`, or `STALE`
- Workspace tree SHA-256 differs from the latest passing validator snapshot
- Any `FailureRecord` remains unresolved without a valid `RetryDelta`
- Any requirement conflict remains unresolved or any requirement is unmapped/blocked/unverified

## Freshness Lifecycle

1. A validator `PASS` records the graph version and the live workspace tree SHA-256.
2. Any subsequent source edit, scope change, or graph evolution demotes affected `VERIFIED` nodes to `COMPLETED`.
3. Re-verification must run against the current tree; stale or mismatched evidence never satisfies the gate.

## Honest Reporting

AXIS distinguishes `COMPLETED` (edits made) from `VERIFIED` (fresh matching proof). Reports must not present unverified work as done, and must disclose unavailable hosts or validators rather than claim live behavior that was only unit-tested.

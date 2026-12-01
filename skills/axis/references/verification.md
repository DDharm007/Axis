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

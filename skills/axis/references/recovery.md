# AXIS Recovery, Retry Intelligence & Graph Evolution

## Failure Fingerprinting

Each failed action derives a deterministic SHA-256 fingerprint combining node ID, command/action, and normalized error signature.

## Non-Identical Retry Enforcement

Repeated identical retries without meaningful change are rejected (`DuplicateRetryBlocked`). Before retrying, `axis recover` or `axis graph evolve` must record at least one non-empty delta:
- `diagnosis` (what caused the failure)
- `context_addition` (newly inspected files/logs/error details)
- `strategy_change` (new implementation approach)
- `parameter_change` (changed command/arguments/configuration)
- `dependency_addition` (inserted prerequisite node)
- `condition_change` (environment or scope change)

## Graph Evolution

When runtime observations reveal missing prerequisites or scope needs:
- Insert `DYNAMIC` prerequisite nodes (`axis graph evolve`)
- Recalculate DAG acyclicity & requirement coverage
- Mark prior verification evidence `STALE`
- Bump graph snapshot version and resume execution from `READY` nodes without discarding original prompt intent.

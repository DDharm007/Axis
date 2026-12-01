# AXIS Lifecycle & Adaptive Planning

## Phases

1. `PROMPT`: Capture verbatim prompt text, SHA-256 digest, source label, and timestamp.
2. `ANALYZE`: Parse natural-language prompt into explicit/implicit clauses, conflicts, and ambiguities.
3. `REQUIREMENTS`: Establish `REQ-NNN` traceability with byte/line spans and priority (`Must`, `Should`, `Preference`).
4. `GRAPH`: Compile all 5 dimensions (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`) and validate zero silent drops + DAG acyclicity.
5. `PLAN`: Select planning depth deterministically (`DIRECT`, `COMPACT`, `DEEP`, `REPLAN`) with explicit human-readable rationale.
6. `EXECUTE`: Dispatch dependency-satisfied `Ready` nodes via scoped `TaskContract` records.
7. `OBSERVE`: Log runtime events, file reads, file mutations, and command failures into SQLite.
8. `EVALUATE`: Classify failures by root category (`BuildFailure`, `TestFailure`, `DependencyMissing`, `ScopeViolation`, etc.).
9. `ADAPT`: Evolve the execution graph cleanly (insert prerequisites, expand scope explicitly, swap validators) and mark affected prior evidence `STALE`.
10. `VERIFY`: Run direct-argv validators via `axis verify`, compute pre/post workspace tree snapshots, and record hash-linked + externally anchored `EvidenceRecord` entries.
11. `REPORT`: Generate the final audit (`axis audit`) and summary report (`axis report`).

## Mode Matrix

- `plan`, `review`, `explore`, `read-only`: Read-only lock enforced; writes and mutating shell commands are denied.
- `implement`: Scoped edits allowed after inspecting existing target files.
- `verify`: Read-only source tree while executing validators.
- `migration`: Forces `DEEP` planning and `HumanApproval` checkpointing before high-risk changes.

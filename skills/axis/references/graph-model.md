# AXIS Five-Dimension Unified Graph

AXIS maintains five connected graph dimensions sharing stable IDs (`REQ-*`, `NODE-*`, `CTX-*`, `VERIF-*`):

1. **Requirement Graph**: What must be achieved, constrained, prohibited, or delivered.
2. **Dependency Graph**: Topological ordering across requirements and execution nodes (validated cycle-free via `petgraph`).
3. **Execution Graph**: Operational nodes covering `TASK`, `CONDITION`, `PARALLEL`, `MERGE`, `VALIDATE`, `DECISION`, `RETRY`, `CHECKPOINT`, `DYNAMIC`, `HUMAN_APPROVAL`, and `FINAL_AUDIT`.
4. **Context Graph**: Relevant files, manifests, entry points, test suites, project instruction files, and git co-change neighbors.
5. **Verification Graph**: Required and optional validators bound to execution tasks and requirements.

## Node State Invariants

- Allowed states: `PENDING`, `READY`, `RUNNING`, `BLOCKED`, `FAILED`, `RETRYING`, `COMPLETED`, `VERIFIED`, `SKIPPED`, `CANCELLED`.
- `COMPLETED` **never** transitions automatically to `VERIFIED`.
- `VERIFIED` requires fresh, non-timed-out `PASS` evidence matching the current graph version and live workspace tree SHA-256.
- Any source mutation or graph evolution demotes `VERIFIED` nodes back to `COMPLETED` until re-verified.

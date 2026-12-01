# AXIS Five-Dimension Graph Model

AXIS compiles every non-trivial request into five interconnected graph dimensions sharing stable canonical identifiers (`REQ-*`, `NODE-*`, `CTX-*`, `VERIF-*`):

1. **Requirement Graph (`Requirement`)**: Captures functional, non-functional, expected-behavior, constraint, prohibition, acceptance-criterion, and delivery items alongside verbatim source spans (`SourceSpan`), priority (`Must`, `Should`, `Preference`), extraction provenance (`Explicit`, `Implicit`), and requirement-to-requirement dependencies/conflicts.
2. **Dependency Graph (`GraphEdge` with `DependsOn` / `Blocks`)**: Encodes prerequisite relationships across requirements and execution nodes, validated strictly acyclic using `petgraph::algo::is_cyclic_directed` and topologically sorted via `petgraph::algo::toposort`.
3. **Execution Graph (`ExecutionNode`)**: Supports all 11 node types:
   - `CHECKPOINT` (`NODE-CHK-START` grounding snapshot)
   - `DECISION` (`NODE-PLAN-DECISION` planning gate)
   - `HUMAN_APPROVAL` (`NODE-HUMAN-APPROVAL` inserted in `BLOCKED` state for unresolved conflicts, ambiguities, or `migration` mode)
   - `CONDITION` (`NODE-COND-SCOPE` scope & prohibition boundary check)
   - `PARALLEL` / `MERGE` (parallel independent tracks + join anchor)
   - `TASK` (`NODE-TASK-NNN` concrete implementation work)
   - `VALIDATE` (`NODE-VAL-REQ-*`, `NODE-VALIDATE-SUITE`)
   - `RETRY` (`NODE-RETRY-POLICY`)
   - `DYNAMIC` (runtime-inserted prerequisite nodes during graph evolution)
   - `FINAL_AUDIT` (`NODE-FINAL-AUDIT` terminal gate blocked until all tasks and validators pass freshness)
4. **Context Graph (`ContextItem`)**: Links inspected repository files, entry points, tests, build configs, instruction files, and git co-change neighbors to relevant requirements.
5. **Verification Graph (`VerificationNode`)**: Binds project test/build suites (plus structural invariant fallback) to execution tasks and requirements with tracked `EvidenceFreshness` (`Missing`, `Fresh`, `Stale`, `Invalidated`).

## Runtime State Machine Invariants

Supported node states: `PENDING`, `READY`, `RUNNING`, `BLOCKED`, `FAILED`, `RETRYING`, `COMPLETED`, `VERIFIED`, `SKIPPED`, `CANCELLED`.

- `COMPLETED` **cannot** transition to `VERIFIED` without `TransitionPermit::VerifiedByEvidence { evidence_id }` linked to a fresh passing validator record.
- Any source mutation (`task complete --changed`, `PostToolUse` write hook, `graph evolve`, or live workspace tree hash drift) demotes `VERIFIED` nodes back to `COMPLETED` and marks prior evidence `STALE`.

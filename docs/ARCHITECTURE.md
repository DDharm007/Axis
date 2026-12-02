# AXIS Architecture

Version: `0.3.0`  
Language: Rust (`2021` / `2024` compatible workspace) + Node/Playwright optional browser probe  
Persistence: SQLite + append-only canonical JSONL evidence & external user-local anchors

---

## 1. Mission and Core Differentiator

AXIS is a graph-guided, requirement-traceable, adaptive coding-agent execution system. Rather than treating coding tasks as flat JSON contracts with static pass/fail checklists, AXIS V2 compiles natural-language user prompts and repository structure into **five interconnected graph dimensions** plus structured **Prompt Intelligence, Application Architecture, Design Contracts (`PageContract`s), and Browser/Visual Verification** that drive adaptive planning, dependency scheduling, dynamic graph evolution upon runtime failures, and freshness-enforced verification (`VERIF-001`, `VERIF-BROWSER`, `VERIF-VISUAL`).

### Core Execution Lifecycle

```text
PROMPT -> ANALYZE -> REQUIREMENTS -> GRAPH -> PLAN -> EXECUTE -> OBSERVE -> EVALUATE -> ADAPT -> VERIFY -> REPORT
```

1. **PROMPT**: Preserve the exact raw prompt text, SHA-256 digest, and character/line source spans as the authoritative source of intent.
2. **ANALYZE**: Incrementally inspect the target repository (languages, frameworks, package managers, entry points, tests, build configs, instruction files, git status, co-changes) before any mutation.
3. **REQUIREMENTS**: Extract explicit and implicit requirements, preferences, constraints, prohibitions, dependencies, acceptance criteria, ambiguities, and contradictions with exact source references.
4. **GRAPH**: Compile the five shared-ID graph dimensions (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`) and validate structural invariants.
5. **PLAN**: Select planning depth (`Direct`, `Compact`, `Deep`, `Replan`) from structural and risk signals with machine-readable explanations.
6. **EXECUTE**: Schedule ready nodes (`Pending -> Ready -> Running`), enforce task contracts, write scope, read-before-write, and failure differentiation guards.
7. **OBSERVE**: Ingest tool telemetry, file mutations, compiler diagnostics, and test outputs into structured `RuntimeObservation` records.
8. **EVALUATE**: Diagnose failures (`MissingDependency`, `TestFailure`, `CompileError`, `ScopeViolation`, `StaleEvidence`, `AmbiguousRequirement`, etc.), compute failure fingerprints, and inspect evidence freshness.
9. **ADAPT**: Propose validated `GraphMutation` transitions (`AddPrerequisiteTask`, `InsertValidateNode`, `SplitTask`, `MarkBlocked`, `RequestHumanApproval`, etc.), version the graph, and invalidate downstream stale evidence without losing prompt traceability.
10. **VERIFY**: Run owned validators under bounded timeouts/process cleanup with working-tree snapshots; enforce strict separation between `Completed` and `Verified`.
11. **REPORT**: Generate requirement coverage reports, redacted audit receipts, execution timelines, and explicit uncertainty disclosures.

---

## 2. Separation of Execution Authority

AXIS enforces a strict boundary between model reasoning and deterministic runtime authority:

| Responsibility | Authority | Mechanism |
|---|---|---|
| Code generation, semantic diagnosis, refactoring edits | Host Coding Agent (LLM) | Host file/search/shell tools guided by AXIS skills and CLI output |
| Prompt archival, requirement extraction & coverage checks | AXIS Rust Runtime | `axis-requirements` parser + `axis-graph` traceability matrix |
| Graph invariant checking, topological scheduling, state transitions | AXIS Rust Runtime | `axis-graph` (`petgraph`) + `axis-runtime` SQLite state machine |
| Scope protection, shell command classification, secret redaction | AXIS Rust Runtime | `axis-security` quote-aware tokenizer & canonical path guards (plus host hooks where supported) |
| Validator execution, snapshots, freshness invalidation, completion gates | AXIS Rust Runtime | `axis-verify` subprocess runner + hash-linked ledger & external anchors |

AXIS explicitly documents host boundaries: when a host environment lacks native tool-interception or stop hooks, enforcement degrades to advisory skill guidance plus explicit CLI gate checks rather than claiming deterministic host blocking.

---

## 3. Workspace Crate Architecture

```text
crates/
├── axis-core/          # Domain IDs, PromptRecord, 11 NodeKinds, 10 NodeStates, 5-graph schema, config, errors
├── axis-requirements/  # NLP/structural prompt extraction, ambiguity/conflict detection, coverage report
├── axis-repo/          # Multi-language discovery, incremental SQLite index, context graph builder
├── axis-graph/         # Petgraph engine, compiler, validator, ASCII/Mermaid/JSON export, dynamic evolution
├── axis-runtime/       # SQLite persistence, execution engine, DAG scheduler, checkpointing, adaptive planner
├── axis-security/      # Quote-aware shell tokenizer, scope guard, injection detector, secret redactor, hook normalizer
├── axis-verify/        # Owned validator runner, tree snapshots, hash-linked ledger + anchor, freshness, retry diff, multi-agent coordinator, Criterion benches
└── axis-cli/           # Unified `axis` CLI binary, host hook entrypoints, benchmark runner, integration & adversarial suites
```

---

## 4. Five Interconnected Graph Dimensions

All five dimensions share canonical identifiers (`ReqId`, `NodeId`, `ContextId`, `VerifId`) stored in a unified graph model (`UnifiedGraph`):

1. **Requirement Graph**: Nodes representing extracted requirements, constraints, prohibitions, preferences, and acceptance criteria (`DerivesFrom`, `Refines`, `ConflictsWith`, `DependsOn`).
2. **Dependency Graph**: Cross-cutting ordering and prerequisite edges across requirements, source modules, build artifacts, and execution tasks.
3. **Execution Graph**: Operational DAG supporting 11 node types:
   - `Task`, `Condition`, `Parallel`, `Merge`, `Validate`, `Decision`, `Retry`, `Checkpoint`, `Dynamic`, `HumanApproval`, `FinalAudit`
   and 10 lifecycle states:
   - `Pending`, `Ready`, `Running`, `Blocked`, `Failed`, `Retrying`, `Completed`, `Verified`, `Skipped`, `Cancelled`
   (**Invariant**: `Completed` never implies `Verified`.)
4. **Context Graph**: Repository files, symbols, entry points, tests, configurations, project instructions, and git co-change neighbors linked to requirements and tasks.
5. **Verification Graph**: Acceptance criteria, owned validators, reproducer checks, working-tree snapshots, and hash-linked evidence records linked to requirements and execution nodes.

---

## 5. Persistence & Storage Layout

Per-project runtime artifacts live under `.axis/` (excluded from version control):
- `.axis/axis.db`: Transactional SQLite WAL database storing runs, raw prompts, extracted requirements, incremental repo index, versioned graph snapshots, task states, checkpoints, failure fingerprints, file locks, observations, and evidence metadata.
- `.axis/runs/<run-id>/evidence.jsonl`: Append-only, hash-linked canonical JSONL evidence ledger for independent CLI audit and portability.
- `~/.axis/anchors/<run-id>.anchor.json`: User-local external head anchor store outside project write scope for detecting silent project-ledger rewrites or truncation.

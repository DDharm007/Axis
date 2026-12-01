# Competitive Gap Matrix

Audit Date: `2026-12-01`  
Target Version: `AXIS v0.1.0`

**Status Legend**: `Implemented` | `Unit-tested` | `Integration-tested` | `Live-host-tested` | `Documented but unverified` | `Partially implemented` | `Known limitation` | `Not implemented`

---

## 1. Feature-by-Feature Comparison Matrix

| Capability Domain | Reference Baseline Harness | AXIS Baseline (Pre-Stage 1) | AXIS v0.1.0 Target State |
|---|---|---|---|
| **Implementation Language & Packaging** | Python 3.9+ scripts + Node.js JS shim (`Unit-tested`) | `Not implemented` | Native Rust Cargo workspace (`8` crates), single CLI binary + bundled SQLite |
| **Verbatim Prompt Preservation** | `Partially implemented` (`objective` string only) | `Not implemented` | Raw prompt SHA-256, source spans, verbatim preservation invariant |
| **Requirement Extraction & Coverage** | `Not implemented` (manual `contract.json` AC list) | `Not implemented` | Automated NL parser: functional/non-functional, constraints, prohibitions, preferences, dependencies, conflicts, ambiguity flags, coverage report |
| **Five-Dimension Graph Architecture** | `Partially implemented` (heuristic repo index + AC state map only) | `Not implemented` | Connected `Requirement`, `Dependency`, `Execution`, `Context`, `Verification` graphs with shared IDs and invariant validator |
| **Execution Graph Node Kinds & States** | `Not implemented` (no DAG node types or scheduler) | `Not implemented` | 11 `NodeKind`s (`Task`..`FinalAudit`) and 10 `NodeState`s enforcing `Completed != Verified` |
| **Repository Discovery & Language Support** | `Unit-tested` (regex symbols/imports, 13 suffixes; no manifest/framework/C/C++ analyzer) | `Not implemented` | 9 priority languages (Rust, TS, JS, Python, Go, Java, C, C++, C#) + fallback, manifest/framework/test/instruction parsing, incremental SQLite index |
| **Adaptive Planning Engine** | `Unit-tested` (rule classifier over manual signal flags) | `Not implemented` | `Direct` / `Compact` / `Deep` / `Replan` computed from requirement, repo, dependency, security, and failure signals with rationale |
| **Dynamic Graph Evolution** | `Not implemented` | `Not implemented` | Observation -> Diagnosis -> Validated `GraphMutation` -> Dependency recalc -> Stale evidence invalidation -> Graph versioning |
| **Failure Diagnosis & Retry Differentiation** | `Partially implemented` (exact JSON action fingerprint ban + manual resolve) | `Not implemented` | Structured failure diagnosis + fingerprint + enforced meaningful `RetryDelta` + loop circuit breaker |
| **Verification & Evidence Freshness** | `Integration-tested` (hash-chained JSONL + user anchor + Git snapshots; `not_git` skips tree hash) | `Not implemented` | SQLite + hash-linked JSONL + external anchor + Git & non-Git tree hashing + freshness invalidation |
| **Completion Gates** | `Integration-tested` (IDE `Stop` hook only; 3-cycle breaker) | `Not implemented` | Runtime completion audit gate requiring fresh evidence, zero unmapped requirements, zero unresolved blockers |
| **Quote-Aware Shell Classification** | `Known limitation` (regex `[;&|\r\n]+` false-positives on quoted text) | `Not implemented` | Quote-aware tokenizer handling `'...'`, `"..."`, escapes, subshells, wrappers, env vars, redirects, Windows/POSIX shells |
| **Security & Prompt-Injection Defense** | `Partially implemented` (scope + redaction; no repo-content injection tagging) | `Not implemented` | Canonical scope + deny-wins forbidden scope + `UntrustedRepoData` tagging + injection scanner + secret redaction |
| **Session Persistence & Crash Recovery** | `Unit-tested` (JSON/JSONL per-conversation dirs) | `Not implemented` | Transactional SQLite `.axis/axis.db` + JSONL ledger + checkpoint & resume engine |
| **Multi-Agent Coordination** | `Partially implemented` (contract derivation + handoff; no worktree manager) | `Not implemented` | Scoped contracts, file locks, conflict detection, Git worktree isolation, independent verifier, sequential fallback |
| **Host Adapters** | `Integration-tested` (Antigravity hooks + OpenCode V1 JS; no Codex/Claude/Cursor) | `Not implemented` | Antigravity native plugin + investigated/documented adapters for Codex, Claude Code, Cursor with strict capability matrix |
| **Benchmark Harness & Corpus** | `Known limitation` (pilot/run blocked on 30-task corpus; 0 live runs) | `Not implemented` | Executable 30-task deterministic corpus + isolated worktree runner + Criterion runtime benchmarks + honest 3-arm harness |
| **Open-Source Governance & Legal** | `Implemented` (MIT, CoC, Contributing, Security) | `Partially implemented` (MIT `LICENSE` committed) | Complete `LICENSE` (Dharm Patel), `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, 9+ docs |

---

## 2. Key Architectural Advantages AXIS v0.1.0 Must Deliver

1. **Zero Silent Requirement Drop**: Every clause in the user's prompt receives a traceable `ReqId` mapped to both `ExecutionNode` and `VerificationNode`, audited by a coverage report before completion.
2. **Adaptive Execution Instead of Static Checklists**: Runtime failures mutate the execution graph cleanly (inserting prerequisites, splitting tasks, requesting human approval, invalidating stale downstream evidence) rather than halting on a flat contract.
3. **Quote-Aware Security & Native Rust Performance**: Eliminates Python hook startup latency and regex shell-splitting false positives while compiling cleanly to a single native binary.
4. **Reproducible Self-Contained Benchmark Execution**: Ships 30 real executable local task fixtures and validators so benchmark execution is testable immediately, while remaining strictly honest about external LLM-backed multi-arm trials.

---

## 3. AXIS v0.1.0 Post-Implementation Classification

- **Workspace & Core Runtime (`axis-core`, `axis-runtime`, `axis-cli`)**: `Integration-tested` (`cli_smoke`, `runtime_integration`, `scheduler_integration`, `recovery_integration`, 36/36 tests passing)
- **Prompt Preservation & Requirement Coverage (`axis-requirements`)**: `Unit-tested` + `Integration-tested` (incl. `proptest` silent-drop property)
- **Multi-Language Repo & Incremental Index (`axis-repo`, `runtime::repo_cache`)**: `Integration-tested` (`detects_all_nine_priority_languages_and_manifests`, `cache_assisted_scan_skips_unchanged_and_reindexes_deltas`, 104 cache hits on `T29`)
- **Five-Dimension Graph Engine (`axis-graph`)**: `Integration-tested` + microbenchmarked (`compile_validate_render_five_dim_graph`: `88.562 µs` Criterion estimate)
- **Quote-Aware Shell & Security (`axis-security`)**: `Unit-tested` + `Integration-tested` (`proptest` unclosed quotes + bypasses + redaction + injection alerts)
- **Anchored Verification & Completion Gates (`axis-verify`)**: `Integration-tested` (freshness invalidation, Git & non-Git hashing, `~/.axis/anchors/`, `Unavailable` blocking)
- **Host Hook & Delegation Adapters (`axis hook`, `axis delegate`, `adapters/*`)**: `Integration-tested` against fixture stdin JSON + git worktrees; live interactive IDE sessions classified as `Partially implemented` / `Documented but unverified` pending external host CLI execution.
- **Deterministic 30-Task Benchmark Corpus (`axis benchmark`)**: `Integration-tested` (`30/30` passing); live 3-arm LLM trials (`claude`, `codex`, `opencode`, `agy`) classified as `Known limitation` (`PENDING_EXTERNAL_AGENT_CLI`).

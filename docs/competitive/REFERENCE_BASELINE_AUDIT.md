# Reference Baseline Technical Audit

Audit Date: `2026-12-01`  
Scope: Independent source-level, schema-level, hook-level, and test-execution audit of the upstream Python-based coding-agent reliability harness reference (hereafter **Reference Baseline Harness**).

> **Methodology Note**: All findings below are derived from inspecting actual source code, schemas, host adapters, hooks, CI/audit scripts, and running the test suite locally on Windows (`python 3.12`). Claims in upstream READMEs were verified against actual implementation and observed test behavior.

---

## 1. Execution Summary & Verified Test Status

Running the Reference Baseline Harness unit suite locally on Windows (`2026-12-01`):
- **Bare system Python** (without optional dependencies `jsonschema` and `PyYAML`): collection/execution fails with `15` import errors and `6` failures due to missing third-party packages.
- **Isolated Python 3.12 virtual environment** (`jsonschema` + `PyYAML` installed, shallow checkout `--depth 1`):
  - `Ran 625 tests in 297.632s`
  - **Passed**: `611` tests (local unit, policy, ledger, packaging, and subprocess fixture tests)
  - **Skipped**: `13` tests (POSIX-specific PATH/signal/process-group fixtures and unavailable git fixture history)
  - **Failed**: `1` test (`test_release_audit_accepts_current_registry_and_schemas`: `added_date` checks depend on full git commit history absent in shallow clones)
- **Live host trajectories / comparative LLM runs**: **None observed or executed** in the upstream repository (`benchmarks/reports/final-deliverable.md` and `docs/production-readiness.md` confirm comparative results and runtime latency measurements remain `BLOCKED`).

---

## 2. Detailed Technical Audit by Subsystem

### 2.1 Agent Skills and Execution Instructions
- **Implementation**: Markdown `SKILL.md` kernel (`skills/.../SKILL.md`), prompt template, session failure notes, `references/*.md`, `resources/*.md`, and role definitions (`investigator`, `reviewer`, `impact-auditor`, `test-adversary`, `verifier`, `coordinator`).
- **Strengths**: Concise 6-invariant core, explicit output format (`What Changed`, `Evidence`, `Unverified`), and verification hierarchy preferring executable evidence over prose.
- **Gaps / Weaknesses**: Skill instructions are advisory prose with low model-precedence; there is no structured prompt-to-requirement parser or traceability guarantee ensuring every user sentence survives planning.
- **Classification**: `Unit-tested` (frontmatter/link validation); `Documented but unverified` (behavioral impact on live coding models).

### 2.2 Runtime Architecture and Policy Engine
- **Implementation**: Python 3.9+ CLI and hook scripts (`policy`, `action`, `evidence`, `context`, `repo`, `guard`, `validator`) backed by JSON/JSONL files in per-session directories.
- **Strengths**: Clean normalization boundary separating host tool names from an internal `Action` model; fail-closed parsing on invalid JSON or unknown modes (`answer` fallback).
- **Gaps / Weaknesses**: Python interpreter startup per hook invocation introduces measurable latency (~15ms+ on Unix; significantly higher subprocess overhead on Windows). No SQLite transactional store, no compiled execution graph, no state-machine scheduler.
- **Classification**: `Unit-tested` / `Integration-tested` (local subprocess fixtures).

### 2.3 Task Contracts and Acceptance Criteria
- **Implementation**: Draft-07 JSON Schema (`contract.json`) with `mode`, `objective`, `acceptance_criteria` (`AC-###`), `non_goals`, `policy` dimensions, `allowed_write_scope`, `forbidden_scope`, `validators` (strict `argv` arrays), `reproducers`, and `required_validators`.
- **Strengths**: Strict `argv` array validation closes shell-string injection and substring validator matching (`shlex.join` exact match).
- **Gaps / Weaknesses**: Contracts must be manually authored or prompted; there is no automated natural-language prompt preservation, requirement decomposition, constraint/prohibition extraction, ambiguity flagging, contradiction detection, or requirement-to-task-to-validator coverage matrix.
- **Classification**: `Unit-tested`.

### 2.4 Repository Inspection and Context Gathering
- **Implementation**: Heuristic regex-based symbol and import extraction across 13 source file extensions (`MAX_FILES = 20000`), nearest-ancestor config file discovery, bounded `git log -n50` co-change calculation, and `mtime_ns + size` cached JSON index; `compile_context` adds UTF-8 `bytes / 4` token budgeting and deterministic output elision.
- **Strengths**: Fast zero-LLM deterministic index, explicit limitation reporting (`source-too-large`, `source-file-limit`), mandatory instruction inclusion (`AGENTS.md`, `SECURITY.md`).
- **Gaps / Weaknesses**: No language-specific package/framework/build/test manifest introspection (beyond basic validator discovery); no incremental single-file index update (re-parses/rebuilds index when invalidated); no C/C++ header/symbol support in `SOURCE_SUFFIXES`; no persistent Context Graph linked to requirement IDs.
- **Classification**: `Unit-tested` / `Known limitation` (heuristic cross-file import stem matching).

### 2.5 Planning and Risk Classification
- **Implementation**: Rule-based `decide(signals)` engine returning `planning` (`direct`, `compact`, `deep`, `replan`), `context_depth` (`target`, `dependency`, `subsystem`), `verification_depth` (`targeted`, `impact`, `full`), `delegation`, and sorted `reason_codes`. High-stakes flags (`destructive`, `security`, `auth`, `migration`, `broad_fanout`) override `trivial`/`read_only` fast-paths.
- **Strengths**: Deterministic, explainable JSON output with safe integer coercion (`_safe_int`).
- **Gaps / Weaknesses**: Operates solely on caller-supplied boolean/integer signal flags rather than analyzing actual prompt requirements, dependency graphs, or repository complexity; does not generate or schedule an execution plan graph.
- **Classification**: `Unit-tested`.

### 2.6 Evidence Ledger and Hash-Linked Records
- **Implementation**: Append-only canonical-JSON SHA-256 hash-chained `evidence.jsonl` paired with user-local external anchor logs (`~/.<harness>/anchors/<session-sha256>.jsonl`) guarded by `fcntl`/`msvcrt` locks and `0o700`/`0o600` POSIX permissions.
- **Strengths**: Detects project-directory ledger truncation or rewrite via out-of-scope user anchors; marks `anchor_pending` fail-closed if anchor append fails.
- **Gaps / Weaknesses**: Explicitly documented as tamper-evident rather than tamper-proof against a same-user process with write access to both workspace and home directory; relies on line-by-line JSONL parsing rather than indexed transactional storage.
- **Classification**: `Unit-tested` / `Known limitation`.

### 2.7 Verification and Evidence Freshness
- **Implementation**: Owned validator runner capturing bounded stdout/stderr (`1 MB`), `300s` default timeout, POSIX `os.killpg` leftover-process detection, Git working-tree SHA-256 snapshots before/after execution, `validation_start_head` boundary tracking, `UNKNOWN_WRITE_TIME` fail-closed sentinel, and `criterion_states` (`PENDING`, `SUPPORTED`, `PASS`, `FAIL`, `BLOCKED`, `UNVERIFIABLE`).
- **Strengths**: Strong separation between telemetry (`SUPPORTED`) and owned validator proof (`PASS`), plus native hook-intercepted validator intent/run/completion correlation.
- **Gaps / Weaknesses**: Leftover-process detection via `os.killpg` is POSIX-only (Windows falls back to single-process `proc.kill()`); non-Git directories downgrade snapshot integrity to `git_snapshot_status: "not_git"` (`working_tree_sha256: null`) rather than hashing workspace files directly.
- **Classification**: `Integration-tested` (local subprocesses); `Known limitation` (Windows process-tree isolation, non-Git file hashing).

### 2.8 Completion Gates
- **Implementation**: Host `Stop` hook enforces contract presence for named sessions, ledger/anchor verification, settled native mutations, zero unresolved failures, completed child sessions, exact contract-bound validator passes, and fresh criteria status; bounded by a 3-cycle trailing `continue` circuit breaker returning explicit `unverified: true`.
- **Strengths**: Fail-closed termination (`unverified: true` instead of false `PASS`) prevents infinite hook loops.
- **Gaps / Weaknesses**: Automatic gate enforcement exists only on the primary native IDE plugin (`Stop` hook); secondary terminal adapters lack an automatic stop gate.
- **Classification**: `Integration-tested` (fixture payloads); `Partially implemented` (host coverage).

### 2.9 Retry and Failure Recovery
- **Implementation**: Logs failed tool fingerprints to `failures.jsonl`, blocks byte-identical retries in `PreToolUse`, and requires `resolve-failure` with anchored `resolution_id`, mandatory file re-reads, and fresh validator PASS before completion.
- **Strengths**: Prevents blind identical retries and binds failure resolution to re-reads + fresh validation.
- **Gaps / Weaknesses**: Fingerprints are exact JSON argument hashes only; there is no root-cause diagnosis engine, no verification that a retry materially changed *strategy* vs cosmetic whitespace/flag tweaks, and no dynamic graph mutation to insert prerequisite tasks or split blocked work.
- **Classification**: `Unit-tested` / `Partially implemented`.

### 2.10 Write-Scope Protection
- **Implementation**: `canonical_path` + volume-aware `path_key` (case/Unicode folding), `forbidden_scope` deny-wins precedence over `allowed_write_scope`, content-SHA-256 read-before-write enforcement, and enumerable shell target checks.
- **Strengths**: Resolves symlinks and `..` traversal before scope comparison; handles case-insensitive vs case-sensitive volumes cleanly.
- **Gaps / Weaknesses**: Cannot constrain non-enumerable file mutations inside scripts/interpreters (`python -c`, `node -e`) or prevent TOCTOU races between hook evaluation and tool execution.
- **Classification**: `Unit-tested` / `Known limitation`.

### 2.11 Shell Command Classification
- **Implementation**: `shlex` tokenization combined with regex command splitting (`[;&|\r\n]+`), wrapper stripping (`env`, `sudo`, `command`, `nohup`, `time`, `nice`, `stdbuf`), `DANGEROUS_ENV_VARS` checks, `git` global flag (`-c`, `-C`, `--git-dir`) & subcommand inspection, recursive `xargs` / `sh -c` bounded to depth 2, and inline `sed` script parsing.
- **Strengths**: Deep wrapper/env bypass coverage and fail-closed defaults on unparsable segments or unknown executables.
- **Gaps / Weaknesses**: Regex splitting on `[;&|\r\n]+` is explicitly documented as **not quote-aware** (causes false-positive `mutation` classifications on benign commands like `echo "a;b"` or `rg "foo|bar"`), and heredoc bodies are mis-split; lacks Windows `powershell`/`cmd` wrapper inspection.
- **Classification**: `Unit-tested` / `Known limitation`.

### 2.12 Host-Specific Enforcement & Integrations
- **Primary IDE Plugin**: Full `hooks.json` (`SessionStart`, `PreToolUse`, `PostToolUse`, `PostInvocation`, `Stop`), `rules/`, `agents/`, bundle builder with `SHA256SUMS`. Documented gaps: host ignores `PreToolUse` denial of `invoke_subagent`; live `PostToolUse` preservation of overwritten args is unverified on live host trajectories.
- **Secondary Terminal Adapter (V1 JS Shim)**: Maps tool events (`tool.execute.before`, `tool.execute.after`) to CLI `guard`; downgrades `force_ask` to hard `deny`; lacks automatic `Stop` hook; V2 hook API unsupported; read-success signal absent in pinned V1 SDK output shape.
- **Other Coding Agents (Codex, Claude Code, Cursor)**: No implemented runtime adapters or tested hook configurations (`Not implemented`).
- **Classification**: `Integration-tested` (payload fixtures); `Documented but unverified` (live host runtime trajectories).

### 2.13 Session Persistence and Isolation
- **Implementation**: SHA-256 hashed conversation IDs map to isolated `.sessions/<key>/` directories with `state.json` and `coverage.json` rebuildable caches plus `state_lock` concurrency protection.
- **Strengths**: Prevents cross-conversation state leakage for named sessions; safe recovery summaries.
- **Gaps / Weaknesses**: Relies on filesystem JSON/JSONL files without transactional SQLite guarantees or versioned execution graphs; legacy nameless payloads still fall back to latest session mtime.
- **Classification**: `Unit-tested`.

### 2.14 Multi-Agent Coordination
- **Implementation**: Parent-to-child contract derivation enforcing scope containment, no read-only->mutating mode escalation, criterion subsets, sibling `scopes_overlap` check, prompt marker + digest claim fallback, and verified child handoff.
- **Strengths**: Prevents child agents from laundering scope or crediting unverified criteria back to parents.
- **Gaps / Weaknesses**: No git worktree isolation automation, no conflict-free file lock scheduling across DAG tasks, and live host cancellation/parallel races are untested (`Partially implemented`).
- **Classification**: `Unit-tested` / `Partially implemented`.

### 2.15 Tests, Benchmarks, Documentation, and Known Limitations
- **Tests**: Extensive Python `unittest` suite (`625` discovered tests; `611` pass, `13` skipped, `1` shallow-clone git date failure locally on Windows).
- **Benchmarks**: `48` draft YAML specifications and `1` local offline repository bug-fix fixture exist, while the CLI blocks `pilot` and `run` until a 30-task OSS corpus with independent executable validators is assembled. Zero live comparative episodes and zero runtime latency p50/p95 benchmarks are measured.
- **Known Limitations**: Explicitly honest readiness board (`docs/production-readiness.md`) listing `Comparative results: BLOCKED`, `Measured performance claims: BLOCKED`, `Runtime overhead measurements: BLOCKED`, and `Full host lifecycle: PARTIAL`.
- **Classification**: `Unit-tested` (benchmark validators & schema honesty checks); `Not implemented` / `Blocked` (live 30-task OSS benchmark execution).

---

## 3. Strategic Engineering Opportunities for AXIS

Based on this audit, AXIS can achieve structural engineering advantages over the Reference Baseline Harness by building:
1. **Compiled Rust Runtime (`axis`)**: Eliminates per-hook Python startup overhead, enforces compile-time type safety across policy/graph boundaries, and ships as a single native binary with bundled SQLite.
2. **True Requirement Intelligence**: Preserves verbatim user prompts with character/line spans, detects ambiguities and contradictions early, separates constraints/prohibitions/preferences/acceptance criteria, and prevents silent requirement loss.
3. **Five-Dimension Unified Graph + Dynamic Evolution**: Replaces flat `contract.json` + one-shot `decide()` flags with interconnected `Requirement`, `Dependency`, `Execution` (11 node kinds, 10 states), `Context`, and `Verification` graphs that mutate safely upon runtime observations while maintaining version history and requirement traceability.
4. **Quote-Aware Shell Tokenizer & Non-Git File Hashing**: Fixes regex delimiter false positives (`echo "a;b"`), covers Windows shells, and computes deterministic workspace tree hashes even outside Git repositories.
5. **Cross-Host Protocol & Worktree Isolation**: Provides verified adapters/guidance across Antigravity, Codex, Claude Code, and Cursor with explicit capability disclosures plus built-in Git worktree isolation for parallel subagents.
6. **Reproducible 30-Task Benchmark Suite & Criterion Runtime Benchmarks**: Ships an immediately runnable 30-task local fixture corpus + validators + Criterion microbenchmarks alongside the isolated 3-arm harness protocol.

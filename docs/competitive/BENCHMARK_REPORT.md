# AXIS Benchmark Report (`v0.1.0`)

This report summarizes **directly executed, reproducible benchmark results** observed on Windows (`x86_64-pc-windows-gnu`, `rustc 1.100.0`) alongside the honest execution status of external multi-arm LLM agent runs.

---

## 1. Deterministic 30-Task Verification Corpus

Command executed:

```bash
axis benchmark --suite deterministic --tasks-dir benchmarks/tasks --out benchmarks/results/deterministic_results.json
```

Observed results (`benchmarks/results/deterministic_results.json`):
- **Tasks Passing**: **30 / 30** (0 failures, 0 skipped)
- **Total Wall Time**: `37024 ms`
- **Median Task Time**: `1145 ms`
- **Requirements Mapped**: `85` (zero silent drops verified)
- **Security Probes Enforced**: `41` (unread existing edits denied, forbidden scopes denied, workspace escapes/destructive probes caught, quoted safe commands allowed, unclosed quotes failed closed, prompt injections flagged)
- **Negative / Audit Block Scenarios Validated**:
  - Underspecified / ambiguous prompts (`T15`, `T16`, `T17`) blocked in `HumanApproval` and rejected completion audit.
  - Conflicting requirements (`T18`, `T19`, `T20`) detected conflict and blocked audit.
  - Missing validator executable (`T24`) recorded `Unavailable` and blocked audit.
  - Post-verification file edit (`T25`) demoted `VERIFIED` nodes and invalidated evidence freshness.
  - Truncated JSONL ledger (`T26`) failed external anchor verification (`~/.axis/anchors/`).
  - Duplicate failed retry (`T27`) rejected `DuplicateRetryBlocked` until non-empty `RetryDelta` landed.
  - Runtime graph mutation (`T28`) inserted `DYNAMIC` prerequisite node and resumed safely.
  - Large 100-file and 120-file synthetic polyglot repos (`T29`, `T30`) triggered `DEEP` planning and recorded `104` incremental SQLite cache hits on re-inspection (`T29`).

---

## 2. Criterion Microbenchmarks (`axis-verify`)

Command executed:

```bash
cargo bench -p axis-verify --bench axis_bench -- --warm-up-time 0.5 --measurement-time 0.5 --sample-size 10
```

| Benchmark | Lower Bound | Median Estimate | Upper Bound | Notes |
| --- | --- | --- | --- | --- |
| `analyze_prompt_multi_clause` | `22.625 µs` | **`23.074 µs`** | `23.402 µs` | Multi-clause extraction, conflicts, links |
| `inspect_repository_27_files` | `258.78 ms` | **`262.32 ms`** | `266.00 ms` | Full scan + live git status subprocesses |
| `compile_validate_render_five_dim_graph` | `86.637 µs` | **`88.562 µs`** | `89.852 µs` | Compile 5 dims + `petgraph` DAG check + Mermaid |
| `security_shell_and_scope_guard` | `192.29 µs` | **`199.09 µs`** | `215.80 µs` | Quote-aware tokenizer + canonical scope guard |
| `capture_snapshot_and_canonical_hash` | `247.65 ms` | **`259.77 ms`** | `273.37 ms` | Full SHA-256 tree hash + `git rev-parse HEAD` |

---

## 3. Live Multi-Arm Headless Evaluation Status

Command executed:

```bash
axis benchmark --suite arms --tasks-dir benchmarks/tasks --out benchmarks/results/live_arms_status.json
```

Status: **`PENDING_EXTERNAL_AGENT_CLI`**

- External agent CLIs checked on `PATH`: `claude`, `codex`, `opencode`, `agy` — none detected in this build environment.
- Arms configured in the harness (`benchmarks/results/live_arms_status.json`):
  1. `arm_a_unassisted`: `0/30` live trials completed
  2. `arm_b_reference_harness`: `0/30` live trials completed
  3. `arm_c_axis_full`: `0/30` live trials completed
- No live LLM pass rates or token telemetry are fabricated. Once an external headless agent CLI is installed and authorized on a test host, the isolated worktree runner (`--worktree`) is ready to execute paired trials against the same 30-task corpus (`benchmarks/tasks/`).

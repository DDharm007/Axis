# AXIS — Graph-Guided, Requirement-Traceable Coding-Agent Execution System

**AXIS** (`v0.1.0`) is a Rust runtime, CLI, and multi-host execution skill system that transforms natural-language software engineering requests and repository state into **five interconnected graph dimensions**, enforcing requirement traceability, grounded edits, failure recovery without blind retries, and fresh evidence verification before completion.

## Key Capabilities

- **Verbatim Prompt Preservation & Zero Silent Drops**: Persists the raw prompt and its SHA-256 digest, decomposes instructions into `REQ-NNN` clauses with byte/line spans, detects ambiguities and contradictions, and tracks mapped vs. unverified coverage.
- **Five Shared-ID Graph Dimensions**:
  - `Requirement` (`REQ-*`), `Dependency` (`DependsOn`/`Blocks`), `Execution` (11 node kinds, 10 runtime states), `Context` (`CTX-*`), and `Verification` (`VERIF-*`), validated acyclic with `petgraph`.
- **Strict Authority Separation (`COMPLETED != VERIFIED`)**:
  - Host LLMs perform reasoning and edits; the Rust runtime validates transitions, schedules ready nodes, invalidates stale evidence on every source edit or graph evolution, and blocks audit passage without fresh matching validator proof.
- **Quote-Aware Security & Anchored Verification**:
  - Distinguishes safe quoted strings (`echo "a;b"`) from unquoted command separators/redirects/wrappers (`env`, `sudo`, `rm`, `cp ../outside`), enforces read-before-write on existing files, redacts secrets, scans untrusted text for prompt injections, and anchors hash-linked evidence outside the workspace (`~/.axis/anchors/`).
- **Dynamic Graph Evolution & Recovery Intelligence**:
  - Blocks identical failed retries (`DuplicateRetryBlocked`) until a meaningful `RetryDelta` (diagnosis, context, strategy, parameters, dependencies, or conditions) is supplied.
- **Cross-Host Adapters & Honest Capability Disclosure**:
  - Native stdin/stdout JSON hook support via `axis hook --host <antigravity|claude|codex|cursor>`, plus multi-agent bounded contracts (`axis delegate`) and Git worktree isolation (`axis worktree`).

## Lifecycle

```text
PROMPT -> ANALYZE -> REQUIREMENTS -> GRAPH -> PLAN -> EXECUTE -> OBSERVE -> EVALUATE -> ADAPT -> VERIFY -> REPORT
```

## Workspace Crates

| Crate | Responsibility |
| --- | --- |
| `crates/axis-core` | Canonical IDs, lifecycle state machine (`Completed != Verified`), config, canonical SHA-256 |
| `crates/axis-requirements` | Verbatim prompt analysis, clause classification, conflicts, ambiguities, coverage |
| `crates/axis-repo` | Multi-language repo discovery (Rust, TS, JS, Python, Go, Java, C, C++, C#), manifests, git co-change |
| `crates/axis-graph` | Five-dimension graph compiler, `petgraph` DAG validator, graph evolution, ASCII/Mermaid renderers |
| `crates/axis-security` | Quote-aware shell classifier, canonical path/scope guard, injection detector, secret redactor |
| `crates/axis-runtime` | SQLite WAL store, adaptive planner, dependency scheduler, incremental repo cache, failure recovery |
| `crates/axis-verify` | Workspace snapshots, hash-linked + external anchor ledger, direct-argv runner, audit gates, Criterion benches |
| `crates/axis-cli` | `axis` binary (`init`, `doctor`, `inspect`, `analyze`, `plan`, `run`, `graph`, `task`, `recover`, `guard`, `hook`, `verify`, `evidence`, `audit`, `delegate`, `worktree`, `benchmark`, `status`, `report`) |

## Quickstart

```bash
# Install from source
cargo install --path crates/axis-cli

# Diagnose environment and initialize workspace
axis doctor --repo .
axis init --repo .

# Inspect repository and start a tracked run
axis inspect . --incremental
axis run --repo . --prompt "Implement check helper in src/lib.rs. Verify cargo test passes." --allowed-scope src/

# Pull ready task, complete implementation, verify independently, and audit
axis task next --repo .
axis task start --repo . --node-id NODE-CHK-START
axis task complete --repo . --node-id NODE-CHK-START --summary "inspected repo"
axis verify --repo . -- cargo test
axis audit --repo .
```

See [docs/QUICKSTART.md](docs/QUICKSTART.md), [docs/CLI_REFERENCE.md](docs/CLI_REFERENCE.md), [docs/GRAPH_MODEL.md](docs/GRAPH_MODEL.md), and [docs/HOST_COMPATIBILITY.md](docs/HOST_COMPATIBILITY.md) for complete usage guides.

## Verification & Benchmark Summary (`v0.1.0`)

- **Workspace Test Suite**: 36/36 tests passing across all workspace crates (`cargo test --workspace`) and `cargo clippy --workspace --all-targets -- -D warnings` clean.
- **Deterministic 30-Task Benchmark Corpus**: **30/30 passed** (`total=37024ms`, `median=1145ms`, `reqs_mapped=85`, `security_probes=41`) covering bug fixes, multi-file features, refactoring, dependency migrations, failing tests, ambiguities, conflicts, security bypasses, missing/stale/tampered evidence, retry deduplication, graph evolution, and 100–120 file incremental polyglot repos.
- **Criterion Microbenchmarks**: Prompt parsing `23.074 µs`, 5-dim graph compile+validate+Mermaid render `88.562 µs`, shell/scope guard `199.09 µs`.
- **Live Headless Multi-Arm Runs**: Left explicitly `PENDING_EXTERNAL_AGENT_CLI` when external agent CLIs (`claude`, `codex`, `opencode`, `agy`) are not installed; see [docs/competitive/BENCHMARK_REPORT.md](docs/competitive/BENCHMARK_REPORT.md).

## Real-World Benchmark: Prompt-Only vs AXIS

To evaluate AXIS empirically outside unit tests, we built **TaskFlow** (a responsive React + TypeScript + Vite project-management app with local persistence, search, filters, sorting, modals, and sample data) twice in isolated workspaces using the exact same [shared specification](docs/benchmark/shared_prompt.md):
- **Arm A — Prompt-Only** ([benchmark/prompt-only](benchmark/prompt-only)): Ordinary coding-agent prompting without AXIS.
- **Arm B — AXIS** ([benchmark/axis](benchmark/axis)): Executed with `skills/axis/SKILL.md` and `axis.exe` (`init`, `analyze`, `run`, `inspect`, `task`, `verify`, `evidence`, `audit`, `report`).

Both arms were frozen before running the same independent Playwright + headless Microsoft Edge acceptance suite (`10` checks across Dashboard, Projects CRUD, Tasks CRUD, Search/Filter/Sort, Reload Persistence, Responsive Layouts, and Console Errors).

### Both Prompts & How AXIS Converted the Prompt Into a Graph

Both arms received the **exact same 2,063-byte prompt** (`sha256: ac56995ec18d175e80878e4950552b9a8237806f409ee979be9d1dc0da806f94`):

> *"Build **TaskFlow**, a modern, responsive project-management web application for individuals and small development teams... (1. Dashboard, 2. Project management, 3. Task management, 4. Task organization, 5. Persistence, 6. Interface, 7. Initial data, Technical constraints: React, TypeScript, Vite, CSS or an appropriate styling library...)"*

- **Arm A (Prompt-Only)** interpreted the prompt directly in context and jumped straight into writing React components, with no persisted requirement IDs, dependency graph, or verification ledger.
- **Arm B (AXIS)** parsed the prompt into **`62` `REQ-NNN` clauses** (`0` silent drops), selected **`DEEP`** planning mode, and compiled a **5-dimension graph (`69` execution nodes, `5` context items, `1` verification node, `256` edges)**. It automatically flagged **`REQ-060`** (`"appropriate styling library"`) as ambiguous and gated execution at `NODE-HUMAN-APPROVAL` (`BLOCKED`):

```mermaid
flowchart TD
    CHK["NODE-CHK-START (CHECKPOINT -> COMPLETED)"] --> PLAN["NODE-PLAN-DECISION (DEEP -> COMPLETED)"]
    PLAN --> GATE["NODE-HUMAN-APPROVAL (BLOCKED: REQ-060 ambiguity)"]
    GATE --> SCOPE["NODE-COND-SCOPE (CONDITION)"]
    SCOPE --> FANOUT["NODE-PARALLEL-FANOUT (62 REQ-* tasks)"]
    FANOUT --> MERGE["NODE-MERGE-JOIN"] --> RETRY["NODE-RETRY-POLICY"] --> AUDIT["NODE-FINAL-AUDIT (audit passed=false)"]
```

Because `axis v0.1.0` does not yet provide an interactive `axis approve` CLI subcommand to unblock `HUMAN_APPROVAL`, downstream `axis task next` paused at `null`. Implementation proceeded cleanly, `axis verify` independently recorded fresh `PASS` evidence (`EVID-f4f4d7c0adf9`, `11,492ms`, chain & external anchor valid), and `axis audit` honestly reported `passed: false` (`62` unverified DAG requirements) rather than faking completion.

### Screenshots

#### Dashboard (`1440x1000`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only dashboard](docs/benchmark/screenshots/prompt-only/dashboard-desktop.png) | ![AXIS dashboard](docs/benchmark/screenshots/axis/dashboard-desktop.png) |

#### Projects (`1440x1000`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only projects](docs/benchmark/screenshots/prompt-only/projects-desktop.png) | ![AXIS projects](docs/benchmark/screenshots/axis/projects-desktop.png) |

#### Tasks (`1440x1000`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only tasks](docs/benchmark/screenshots/prompt-only/tasks-desktop.png) | ![AXIS tasks](docs/benchmark/screenshots/axis/tasks-desktop.png) |

#### Task Dialog (`1440x1000`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only task dialog](docs/benchmark/screenshots/prompt-only/task-dialog-desktop.png) | ![AXIS task dialog](docs/benchmark/screenshots/axis/task-dialog-desktop.png) |

#### Mobile Dashboard (`390x844`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only mobile](docs/benchmark/screenshots/prompt-only/dashboard-mobile.png) | ![AXIS mobile](docs/benchmark/screenshots/axis/dashboard-mobile.png) |

### Results

| Metric | Prompt-Only | AXIS |
| --- | ---: | ---: |
| Independent Playwright checks passed | **10 / 10 (100.0%)** | **9 / 10 (90.0%)** |
| Build (`vite build`) | PASS (`558ms`) | PASS (`534ms`) |
| TypeScript (`tsc --noEmit`) | PASS | PASS |
| Linter (`oxlint`) | PASS (`0 err, 3 warn`) | PASS (`0 err, 0 warn`) |
| Console / runtime errors | **0** | **1 (`404 /favicon.ico`)** |
| Requirements traced & mapped | `N/A` | **62 / 62 (100%)** |
| Graph nodes / edges | `N/A` | **69 nodes / 256 edges** |
| Anchored verification evidence | `N/A` | **PASS (`11,492ms`, anchor verified)** |
| AXIS completion audit | `N/A` | **BLOCKED (`REQ-060` approval gate)** |

**Honest takeaway**: Prompt-Only delivered faster with zero CLI overhead and scored `10/10` on Playwright checks (Arm B hit one `/favicon.ico` 404 console error that static `tsc && vite build` did not catch). AXIS demonstrated stronger structural traceability (`62/62` requirements mapped), caught an underspecified constraint (`REQ-060`) before implementation, produced tamper-evident build proof, and refused to falsely mark unapproved DAG nodes `VERIFIED` — while revealing that `axis v0.1.0` needs an interactive `axis approve` command and stronger Markdown heading tokenization.

### Benchmark Methodology

Full raw logs, requirement tables, environment metadata, limitations, and reproduction steps are published in:
- [Comparative Benchmark Report](docs/benchmark/COMPARATIVE_BENCHMARK.md)
- [Machine-Readable Results](docs/benchmark/results.json)
- [Raw Execution & Acceptance Logs](docs/benchmark/logs/)

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Dharm Patel.

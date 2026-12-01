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
- **Arm B — AXIS** ([benchmark/axis](benchmark/axis)): Executed with `skills/axis/SKILL.md` and `axis.exe` (`init`, `analyze`, `run`, `approve`, `inspect`, `task`, `verify`, `evidence`, `audit`, `report`).

Both arms were evaluated with the exact same **16-check independent Playwright + engineering suite** covering Dashboard, Projects CRUD, Tasks CRUD, Search/Filter/Sort, Reload Persistence, Responsive Layouts, Keyboard Navigation, Corrupted-Storage Recovery, JSON Backup Export/Import, Kanban Board View, Console Errors, Automated Unit Tests, and Zero-Warning Linting.

### Both Prompts & How AXIS Converted the Prompt Into a Graph

Both arms received the **exact same 2,063-byte prompt** (`sha256: ac56995ec18d175e80878e4950552b9a8237806f409ee979be9d1dc0da806f94`):

> *"Build **TaskFlow**, a modern, responsive project-management web application for individuals and small development teams... (1. Dashboard, 2. Project management, 3. Task management, 4. Task organization, 5. Persistence, 6. Interface, 7. Initial data, Technical constraints: React, TypeScript, Vite, CSS or an appropriate styling library...)"*

- **Arm A (Prompt-Only)** interpreted the prompt directly in context and jumped straight into writing React components—shipping solid core CRUD (`13/16`), but with no persisted requirement IDs, `3` React linter warnings, `0` automated unit tests, and no JSON backup export/import or Kanban view.
- **Arm B (AXIS)** parsed the prompt into **`48` `REQ-NNN` clauses** (`0` silent drops), selected **`DEEP`** planning mode, and compiled a **5-dimension graph (`55` execution nodes, `12` context items, `1` verification node, `240` edges)**. It flagged **`REQ-046`** (`"appropriate styling library"`) as ambiguous at `NODE-HUMAN-APPROVAL`, resolved it explicitly via `axis approve`, drove all implementation waves with `axis task start --all-ready` / `complete --all-running`, verified `7/7` Vitest unit tests + `0` lint warnings + `vite build` via `axis verify`, and passed `axis audit` (`48/48` verified, hash chain & external anchor valid):

```mermaid
flowchart TD
    CHK["NODE-CHK-START (COMPLETED)"] --> PLAN["NODE-PLAN-DECISION (DEEP -> COMPLETED)"]
    PLAN --> GATE["NODE-HUMAN-APPROVAL (axis approve -> VERIFIED)"]
    GATE --> SCOPE["NODE-COND-SCOPE (COMPLETED)"]
    SCOPE --> FANOUT["NODE-PARALLEL-FANOUT (48 REQ-* tasks)"]
    FANOUT --> MERGE["NODE-MERGE-JOIN"] --> RETRY["NODE-RETRY-POLICY"] --> AUDIT["NODE-FINAL-AUDIT (passed=true, 48/48 verified)"]
```

### Screenshots

#### Dashboard (`1440x1000`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only dashboard](docs/benchmark/screenshots/prompt-only/dashboard-desktop.png) | ![AXIS dashboard](docs/benchmark/screenshots/axis/dashboard-desktop.png) |

#### Projects (`1440x1000`)

| Prompt-Only | AXIS |
|---|---|
| ![Prompt-only projects](docs/benchmark/screenshots/prompt-only/projects-desktop.png) | ![AXIS projects](docs/benchmark/screenshots/axis/projects-desktop.png) |

#### Tasks List & AXIS Kanban Board (`1440x1000`)

| Prompt-Only (List Only) | AXIS (List + Kanban Board Toggle) |
|---|---|
| ![Prompt-only tasks](docs/benchmark/screenshots/prompt-only/tasks-desktop.png) | ![AXIS tasks board](docs/benchmark/screenshots/axis/tasks-board-desktop.png) |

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
| Independent 16-check suite | **13 / 16 (81.25%)** | **16 / 16 (100.0%)** |
| Build (`vite build`) | PASS (`558ms`) | PASS (`441ms`) |
| TypeScript (`tsc --noEmit` / `tsc -b`) | PASS | PASS |
| Linter (`oxlint`) | PASS (`0 err, 3 warn`) | **PASS (`0 err, 0 warn`)** |
| Automated unit tests (`vitest`) | **None (`0` tests)** | **7 / 7 PASS** |
| Console / runtime errors | **0** | **0** |
| JSON backup export / import | Missing | **Implemented & verified** |
| List + Kanban Board view | List only | **List + 3-column Board** |
| Requirements traced & verified | `N/A` | **48 / 48 (100%)** |
| Hash-chained verification audit | `N/A` | **`passed: true` (anchor matched)** |
| End-to-end wall-clock | **123.9s** | **242.8s** |

**Honest takeaway**: Prompt-Only is ~2x faster for quick prototypes and handled core CRUD well (`13/16`), but stopped without automated unit tests, left `3` React linter warnings, and missed deeper data-loss protection (JSON export/import) and multi-view task workflows. AXIS cost more upfront orchestration (`242.8s`), yet produced measurable engineering rigor: it caught `REQ-046` before coding, drove all `48/48` traced requirements to completion, enforced `7/7` passing unit tests + `0` lint warnings + `0` console errors, and proved completion with a hash-chained `axis audit` (`passed: true`) and `16/16` independent checks.

### Benchmark Methodology

Full raw logs, requirement tables, environment metadata, limitations, and reproduction steps are published in:
- [Comparative Benchmark Report](docs/benchmark/COMPARATIVE_BENCHMARK.md)
- [Machine-Readable Results](docs/benchmark/results.json)
- [Raw Execution & Acceptance Logs](docs/benchmark/logs/)

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Dharm Patel.

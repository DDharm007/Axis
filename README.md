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

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Dharm Patel.

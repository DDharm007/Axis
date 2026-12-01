# AXIS Benchmark Suite

AXIS separates **deterministic system verification** (reproducible without LLM keys) from **live multi-arm agent benchmarks** (which invoke external coding-agent CLIs inside isolated git worktrees).

## Directory Layout

- `tasks/`: 30 structured task specifications (`T01`–`T30`) covering bug fixes, multi-file features, refactoring, dependencies, test failures, ambiguities, conflicts, security boundaries, unexpected runtime conditions, recovery loops, and large repositories.
- `validators/spec.json`: Independent invariant catalog checked against every executed task workspace and runtime ledger.
- `results/`: Output directory for reproducible deterministic benchmark reports (`deterministic_results.json`) and live 3-arm status reports (`live_arms_status.json`).

## Running Deterministic Benchmarks

Execute all 30 tasks with real SQLite runs, graph compilation, scheduler ordering, adversarial policy probes, freshness invalidation, and completion audits:

```bash
axis --json benchmark --suite deterministic --tasks-dir benchmarks/tasks --out benchmarks/results/deterministic_results.json
```

Run isolated Git worktree mode (`--worktree`):

```bash
axis --json benchmark --suite deterministic --worktree --tasks-dir benchmarks/tasks
```

## Running Criterion Microbenchmarks

Measure prompt parsing, repository indexing, 5-dimension graph compilation/validation, shell classification, and workspace tree hashing latency:

```bash
cargo bench -p axis-verify
```

## Live Multi-Arm Comparative Evaluation

`axis benchmark --suite arms` prepares isolated git worktrees for three arms (`unassisted-agent`, `reference-harness`, `axis-full`) when external agent CLIs (`claude`, `codex`, `opencode`, `agy`) are configured via `--agent-cmd`. If no headless agent binary is present on `PATH`, the runner honestly reports `PENDING_EXTERNAL_AGENT_CLI` instead of synthesizing trial scores.

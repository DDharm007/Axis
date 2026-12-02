# Contributing to AXIS

Thank you for contributing to AXIS! Every change must preserve AXIS's core engineering guarantees: verbatim prompt traceability, `COMPLETED != VERIFIED`, fail-closed security gates, and honest verification disclosures.

## Development Prerequisites

- Rust stable toolchain (`rustc >= 1.85` / tested on `1.100.0`) with `cargo`, `rustfmt`, and `clippy`
- `git` on `PATH` (optional for basic non-Git runs; required for `git worktree` isolation)
- Optional external language toolchains when running live validators outside AXIS tests (`cargo`, `node`/`npm`, `python3`, `go`, `dotnet`, `cmake`, `mvn`)

## Local Verification Workflow

Run all quality gates before opening a pull request:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

Run the Criterion microbenchmark suite:

```bash
cargo bench -p axis-verify --bench axis_bench
```

## Skill Reference Validation

When changing `skills/axis/SKILL.md`, `skills/axis/references/`, or the host adapters, validate the skill structure:

```bash
node scripts/validate_skill.mjs
```

This checks `SKILL.md` frontmatter/sections, resolves every cited reference, flags orphan references, and enforces each design-language section contract. Keep `SKILL.md` concise and push detail into references (progressive disclosure).

## Workspace Structure

- `crates/axis-core`: Core domain types, canonical IDs, lifecycle state machine, configuration, and SHA-256 helpers
- `crates/axis-requirements`: Verbatim prompt parser, clause classification, conflict/ambiguity detection, and coverage reporting
- `crates/axis-repo`: Multi-language repository discovery, manifest/test extraction, and git co-change inspection
- `crates/axis-graph`: Five-dimension unified graph compiler, `petgraph` DAG validator, graph evolution, and renderers
- `crates/axis-security`: Quote-aware shell classifier, canonical scope guards, prompt-injection scanner, and secret redactor
- `crates/axis-runtime`: Transactional SQLite WAL store, adaptive planner, dependency scheduler, and failure recovery engine
- `crates/axis-verify`: Workspace tree snapshots, hash-linked + externally anchored ledger, direct-argv runner, completion audit gates, and multi-agent lock/worktree coordinator
- `crates/axis-cli`: User-facing CLI (`axis`) and native host hook handler (`axis hook`)

## Engineering Rules

1. Never weaken security boundaries, bypass `PreToolUse`/`Stop` guards, or soften completion gates.
2. Never promote `NodeState::Completed` directly to `NodeState::Verified` without fresh, matching `EvidenceRecord` proof.
3. Preserve existing documentation and user-facing disclosures accurately — never claim live host behavior that was only unit-tested.
4. Keep code modular with shallow nesting and explicit error types (`AxisError` / `anyhow::Result`).

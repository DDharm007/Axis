# Changelog

All notable changes to AXIS are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-01

### Added
- **Rust Multi-Crate Architecture**: Built modular Cargo workspace (`axis-core`, `axis-requirements`, `axis-repo`, `axis-graph`, `axis-security`, `axis-runtime`, `axis-verify`, `axis-cli`).
- **Verbatim Prompt & Requirement Intelligence**: Added exact prompt SHA-256 archival, `REQ-NNN` clause classification, byte/line `SourceSpan` tracking, implicit verification extraction, dependency linking, ambiguity flagging, conflict detection, and zero-silent-drop validation (`axis analyze`).
- **Multi-Language & Incremental Repository Inspection**: Supported Rust, TypeScript, JavaScript, Python, Go, Java, C, C++, and C# plus fallback scanning, SQLite file-hash incremental caching (`axis inspect --incremental`), instruction discovery, and git co-change Context Graph construction.
- **Five-Dimension Unified Graph Engine**: Implemented shared-ID `Requirement`, `Dependency`, `Execution`, `Context`, and `Verification` graph compilation (`petgraph` acyclicity + toposort), ASCII/Mermaid/JSON visualization, and versioned dynamic graph evolution (`axis graph validate|show|evolve`).
- **Adaptive Execution & Failure Recovery**: Implemented deterministic `DIRECT`/`COMPACT`/`DEEP`/`REPLAN` mode selection with rationale, dependency scheduler, task contracts, failure classification, duplicate-retry blocking lacking `RetryDelta`, and circuit-breaker budgets (`axis plan|run|task|recover`).
- **Quote-Aware Security & Verification Gates**: Added quote-aware shell command tokenizer/classifier, canonical scope & read-before-write guards, indirect prompt-injection scanner, secret redaction, direct-argv validator runner, workspace pre/post tree hashing across Git and non-Git directories, triple-anchored hash-linked ledger (`.axis/axis.db`, `evidence.jsonl`, `~/.axis/anchors/<run-id>.anchor.json`), and strict `Completed != Verified` completion audits (`axis guard|verify|evidence|audit`).
- **Multi-Agent Delegation & Cross-Host Adapters**: Added `axis delegate`, `axis worktree`, `axis hook --host <antigravity|claude|codex|cursor>`, universal skills (`skills/axis/`), and native/portable host adapters (`adapters/{antigravity,codex,claude-code,cursor}`).
- **Benchmarks & Open-Source Governance**: Added 30-task deterministic verification corpus (`benchmarks/tasks/T01`–`T30`), `axis benchmark` (`deterministic` and `arms`), Criterion microbenchmarks (`axis_bench`), adversarial test suite, and complete repository documentation (`MIT` License, Copyright (c) 2026 Dharm Patel).

# AXIS Documentation

Start here for AXIS usage, architecture, and the UI Design Intelligence skill layer.

## Getting Started
- [Quickstart](QUICKSTART.md) — a tracked change from prompt to verified completion.
- [Installation](INSTALLATION.md) — build/install, host staging, and skill validation.
- [CLI Reference](CLI_REFERENCE.md) — commands and flags.

## Execution System
- [Architecture](ARCHITECTURE.md) — runtime, graph dimensions, and verification.
- [Graph Model](GRAPH_MODEL.md) — the five shared-ID dimensions.
- [Requirement Traceability](REQUIREMENT_TRACEABILITY.md) — verbatim prompts and `REQ-*` coverage.
- [Verification](VERIFICATION.md) — evidence chain, freshness, and completion gates.
- [Security Model](SECURITY_MODEL.md) — quote-aware shell/scope guards and redaction.
- [Host Compatibility](HOST_COMPATIBILITY.md) — per-host enforcement matrix.
- [V2.1 Root-Cause Report](V2_1_ROOT_CAUSE_REPORT.md) — visual-quality investigation.
- [V0.5 Root-Cause Report](V0_5_ROOT_CAUSE_REPORT.md) — skill audit behind V0.5.0.

## UI Design Intelligence (V0.5.0)
- [UI Design Intelligence guide](UI_DESIGN_INTELLIGENCE.md) — languages, selection, adaptation, validation status.
- [Skill reference index](../skills/axis/references/README.md) — the on-demand reference library.
- [Release notes V0.3.0](RELEASE_NOTES_V0_3_0.md).
- [Release notes V0.4.0](RELEASE_NOTES_V0_4_0.md) — V3 three-arm benchmark results.
- [Release notes V0.5.0](RELEASE_NOTES_V0_5_0.md) — final skill refinement and six-category benchmark.

## Benchmarks
- [V0.5 Six-Category Benchmark](benchmark/v0.5/README.md) — three arms × six product categories, four viewports, genuine captures.
- [V3 Three-Arm Benchmark](benchmark/v3/README.md) — prompt-only vs. looping vs. looping + AXIS, with real screenshots and metrics.
- [V2.1 Report](benchmark/v2.1/REPORT.md)
- [Comparative Benchmark](benchmark/COMPARATIVE_BENCHMARK.md)
- [Competitive Analysis](competitive/BENCHMARK_REPORT.md)

## Contributing
- [Contributing guide](../CONTRIBUTING.md) — includes skill validation with `node scripts/validate_skill.mjs`.

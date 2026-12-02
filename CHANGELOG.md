# Changelog

All notable changes to AXIS are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.5.0] - 2026-12-02

### Added
- **Final Design Quality Checklist (`skills/axis/references/design-quality-checklist.md`)**: Eight pre-completion gates — DESIGN, TYPOGRAPHY, LAYOUT, COMPONENTS, RESPONSIVENESS, FUNCTIONALITY, ACCESSIBILITY, FINAL QUALITY — with explicit evidence requirements, closing the gap where "captured" was mistaken for "inspected".
- **V0.5 six-category benchmark (`benchmark/v0.5/`, `docs/benchmark/v0.5/`)**: Generalized harness and shared prompt contract across developer platform, operations dashboard, marketplace, creative app, editorial site and analytics product; three arms (one-pass, measured-looping, AXIS V0.5.0) built in isolated workspaces with four viewports (1440×1000, 768×1024, 390×844, 320×640), genuine screenshots, per-app `metrics.json`, design briefs and inspection logs.
- **Published V0.5 results (`docs/benchmark/v0.5/README.md`)**: Per-app A/B/C tables, metric definitions, supported/unsupported claims, evidence index and honest limitations. Arm C reaches 0 undersized touch targets in all six apps (vs 2–83), the best contrast floor in five of six, and a larger type-scale ratio in four of six. Overflow saturated at 0 across all arms and is presented as such, not as a win.
- **Root-cause report (`docs/V0_5_ROOT_CAUSE_REPORT.md`)**: V0.4 skill audit that motivated each reference change.

### Changed
- **Skill references (`skills/axis`)**: `typography`, `responsive-design`, `component-design`, `implementation-workflow`, `page-composition-recipes`, `quality-budgets` and `visual-verification` were refined for per-category composition, mobile-first structures, 44×44 budgets, the 320 px check, and a verify-then-correct loop; added `interaction-and-accessibility`. `SKILL.md` declares the UI mode complete and future work maintenance-only.
- **Validation (`scripts/validate_skill.mjs`)**: Extended structural checks for the new reference contract.
- **README**: Added the "AXIS V0.5.0 — Final UI Design Skill Refinement" section with skill changes, lessons, six-app three-arm tables and genuine desktop/mobile captures; V3 and V2.1 results retained as history.
- **Version**: Workspace bumped to `0.5.0` (`Cargo.toml`, `Cargo.lock`).

### Validation
- All V0.5 numbers come from `benchmark/v0.5/capture.mjs` runs against served builds; every screenshot was inspected and corrective edits re-captured. No results are hand-written and no captures were manipulated.
- Regression gates: `node scripts/validate_skill.mjs`, `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## [0.4.0] - 2026-12-02

### Added
- **V3 three-arm benchmark (`benchmark/v3/`, `docs/benchmark/v3/`)**: Same prompt, stack, and Playwright harness across three methods for building ATLAS, an engineering operations command center (plain HTML/CSS/JS, localStorage, full CRUD): **Arm A** one-pass prompting, **Arm B** generic looping without AXIS (three measured cycles), and **Arm C** looping + AXIS V0.3.0 (filled design brief, quality budgets, per-route composition, 12-dimension critique loop). Published real screenshots, per-iteration evidence, raw `metrics.json` per arm, methodology, and an honest limitations section.
- **Reproducible capture harness (`benchmark/v3/capture.mjs`)**: Playwright-core + system Edge, four routes × Desktop `1440×1000` / Tablet `768×1024` / Mobile `390×844`, measuring overflow, WCAG contrast samples, heading/body ratio, font families, SVG chart count, console/request errors, and five functional CRUD/persistence checks.
- **Measured Arm C results**: 3 font families (vs 1/1), 8 chart instances across 4 idioms (vs 1/3), minimum sampled contrast 5.18:1 with 0 violations (vs 12 nodes at 2.62:1 for Arm A; 0 at 5.02:1 for Arm B), H1/body scale 3.4× (vs 1.71×/1.86×), 0 px overflow at all three viewports, 0 console errors, and 5/5 functional checks for every arm.

### Changed
- **README**: Replaced the retired V2/V2.1 screenshot galleries with textual report links and added a V3 section with the measured comparison table and current screenshot evidence.
- **Version**: Workspace bumped to `0.4.0` (`Cargo.toml`, `Cargo.lock`).

### Removed
- **Old experiment screenshots**: Deleted all image assets under `docs/benchmark/v2/` and `docs/benchmark/v2.1/` (85 files) so published visual evidence is not stale; their text reports, JSON results, and logs remain.

### Validation
- All V3 numbers and screenshots come from `capture.mjs` runs against the three served apps; no results are hand-written.
- `cargo metadata --offline` regenerated `Cargo.lock` at `0.4.0`.

## [0.3.0] - 2026-12-02

### Added
- **AXIS UI Design Intelligence (`skills/axis`)**: A progressive-disclosure reference layer that upgrades the existing skill so supported coding agents design and implement distinctive frontend interfaces inside the user's own project — without adding a new app, builder, or agent. `SKILL.md` gains a concise UI Design Intelligence section with an on-demand routing table plus a mandatory anti-generic rule.
- **Eight dedicated design-language references**: `skeuomorphism`, `glassmorphism`, `liquid-glass`, `brutalism`, `minimalism`, `neo-industrial`, `swiss-editorial`, and `retro-futurism`, each covering philosophy, visual characteristics, typography, color, layout, surfaces, component design, interaction/states, motion, responsive behavior, accessibility, implementation guidance, common mistakes, and a checklist.
- **Foundational and process references**: `design-intelligence`, `design-language-selection`, `typography`, `color-systems`, `spacing-and-layout`, `component-design`, `product-ui-patterns`, `anti-generic-ui`, `micro-interactions`, `responsive-design`, `accessibility`, `existing-project-awareness`, `implementation-workflow` (15-step sequence), and `visual-quality-checklist` (aligned to `axis verify-visual`'s 12 dimensions).
- **Reference library index**: `skills/axis/references/README.md` groups execution-system references (V2.1) and UI Design Intelligence references (V0.3.0) with explicit loading rules.
- **Skill structure validator (`scripts/validate_skill.mjs`)**: Validates `SKILL.md` frontmatter/sections, resolves every cited reference, flags orphan references, and enforces each design-language section contract. Documented in `scripts/README.md`.
- **Documentation**: Added `docs/UI_DESIGN_INTELLIGENCE.md` and adapter guidance (`claude-code`, `codex`, `antigravity`, `cursor`) describing on-demand design-reference loading.

### Changed
- **Skill metadata**: `SKILL.md` promoted to V0.3.0 with a description covering UI Design Intelligence; workspace version bumped to `0.3.0`.
- **Host adapters**: Adapter `SKILL.md`/`axis.mdc` files now point frontend tasks at the design references and the visual-quality checklist.

### Validation
- Structural validation passes via `node scripts/validate_skill.mjs`. Rendered per-language build tests (eight design-language applications plus an unspecified-style selection test) are planned follow-up work and are **not** claimed as completed; no fabricated screenshots or results are included.

## [0.2.1] - 2026-12-02

### Added
- **V2.1 Frontend Quality Contracts (`axis-core`, `axis-graph`)**: Added `FrontendIntelligenceProfile`, `ComponentHierarchySpec`, `PageQualityContract`, `VisualCritiqueReport`, `VisualFinding`, `MeasuredPageVisualMetrics`, and `RefinementIterationRecord` (`crates/axis-core/src/v2_1.rs`), plus domain-adaptive frontend synthesis (`crates/axis-graph/src/frontend_intelligence.rs`) and dependency-ordered UI graph layers (`NODE-DESIGN-TOKENS` -> `NODE-COMP-*` / `NODE-DATA-STORE` -> `NODE-TASK-*` -> `NODE-PAGE-*` -> `NODE-CRITIQUE-VISUAL`).
- **Focused Task Briefs (`axis-runtime`, `axis-cli`)**: Added `FocusedTaskBrief` (`axis task brief [--node-id <id> | --all-ready]`) scoping each coding-agent turn to its linked requirements, `PageQualityContract`, relevant `ComponentHierarchyItem`s, prohibited anti-patterns, and acceptance checks.
- **Multi-Route Visual Capture, 12-Dimension Critique & Bounded Refinement Loop (`axis-verify`, `scripts/browser_probe.mjs`, `axis-cli`)**: Added `axis verify-visual` (`evaluate_12_dimension_critique` and `verify_visual_iteration`), capturing per-route Desktop/Tablet/Mobile screenshots and objective DOM/CSS visual telemetry (`heading/body` scale ratio, WCAG contrast, clipping, overflow, card `<select>` clutter, SVG geometry variety), preserving iteration directories (`iter-1/`, `iter-2/`, ...), automatically spawning `NODE-DYN-*` corrective tasks, and enforcing visual freshness in `run_completion_audit`.
- **Root-Cause Report & Fresh V2.1 Benchmark (`docs/V2_1_ROOT_CAUSE_REPORT.md`, `docs/benchmark/v2.1/`)**: Published V2.0 failure investigation and fresh side-by-side ORBIT V2.1 experiment (`Arm A` vs `Arm B`) demonstrating real defect capture (`12` WCAG contrast findings + burndown curve + favicon 404) and verified convergence to `0` critical/major visual defects (`47/47` requirements verified).

### Fixed
- **Mobile Drawer Navigation Discovery (`scripts/browser_probe.mjs`)**: Automatically detects offscreen slide-over navigation drawers via `boundingBox()` viewport bounds and opens mobile menu toggles before routing assertions.
- **Corrective Dynamic Node Tracking (`crates/axis-verify/src/visual_critique.rs`)**: Matched `NODE-DYN-` dynamic node prefixes accurately and flagged empty probe metrics as Critical `Completeness` defects.

## [0.2.0] - 2026-12-02

### Added
- **Prompt Intelligence Engine (`axis-requirements`)**: Added `analyze_prompt_intelligence` (`PromptIntelligenceProfile`, entities, entity relationships, workflows, and epistemic requirement classifications distinguishing `Explicit`, `StronglyImplied`, `InferredDecision`, `OptionalEnhancement`, and `UnresolvedAmbiguity`), plus dense single-paragraph capability decomposition and bold Markdown heading guards (`bold_numbered_headings_do_not_split_on_ordinal_dot`, `decomposes_dense_single_paragraph_and_builds_v2_intelligence`).
- **Application Architecture & Design Intelligence (`axis-graph`)**: Added domain-adaptive `synthesize_architecture_and_design` (`ApplicationArchitecture`, `DesignContract`, `PageContract`s, routes, breakpoints, design tokens, shared component hierarchy, and revisable `inferred_decisions`), connected directly into `UnifiedGraph` (`axis architecture`).
- **Independent Browser & Visual Verification (`axis-verify`, `axis-cli`, `scripts/browser_probe.mjs`)**: Added `axis verify-browser`, `VerificationMethod::{BrowserFunctional, VisualAudit, DepthCheck}`, `BrowserVerificationReport` persistence, headless Edge/Chromium page-depth and viewport overflow checks (`1440x1000`, `768x1024`, `390x844`), console/network defect detection, and fail-closed staleness gating inside `run_completion_audit`.
- **Approval & Batch Execution CLI (`axis-cli`, `axis-runtime`)**: Added `axis approve` for `NODE-HUMAN-APPROVAL` gates and `axis task start --all-ready` / `axis task complete --all-running`.
- **Real-World V2 ORBIT Comparative Benchmark (`docs/benchmark/v2/`)**: Conducted paired single-paragraph experiment (`Arm A` Prompt-Only `17/20` vs `Arm B` AXIS V2 `20/20`) with 12 screenshots per arm, raw logs, and complete AXIS V2 evidence ledger (`47/47` verified).

### Fixed
- **Windows Command Execution & Snapshot Filtering (`axis-verify`)**: Auto-resolved `.cmd` wrappers (e.g., `npm`, `npx`) on Windows when spawning validators, and excluded `dist/`, `.vite/`, and `*.tsbuildinfo` artifacts in `snapshot.rs` to prevent JS/Vite build outputs from falsely invalidating verify snapshots.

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

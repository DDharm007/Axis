# AXIS — Graph-Guided, Requirement-Traceable Coding-Agent Execution System

**AXIS (`v0.5.0`)** is a skill that teaches your coding agent to build software the careful way: understand the request, keep every requirement visible, verify instead of assuming, and design interfaces that look deliberate. It is Markdown that your agent loads — not a program you have to install.

**You do not need Rust, a compiler, or any build step to use it.** Copy this repository URL and paste this instruction into whichever coding agent you use (Antigravity, Cursor, Claude Code, Codex, Windsurf, Copilot, or similar):

```text
Load the AXIS skill from https://github.com/DDharm007/Axis
Start with skills/axis/SKILL.md, then load the reference files it points to.
Use the skill in this project to build <what I want>.
```

The agent reads `SKILL.md` and its references directly from the repository and applies them inside your project; nothing is installed on your machine. The skill includes a **skill-only mode** that skips the optional CLI graph steps while keeping the design brief, quality checklist and screenshot inspection. If your agent cannot browse the web, clone the repository (or copy the `skills/axis/` folder) and point the agent at that path instead of the URL.

For teams that want deterministic enforcement on top of the guidance, the same repository ships an optional Rust runtime and CLI (`axis`) that turns requests and repository state into **five interconnected graph dimensions** with **Domain-Adaptive Frontend Intelligence, Ordered Component Hierarchy, 12-Dimension Page Quality Contracts, Focused Task Briefs, and a Bounded Iterative Visual Critique Loop (`axis verify-visual`)**. The skill itself is benchmarked against prompt-only and generic-looping baselines in the [V0.5 six-category study](docs/benchmark/v0.5/README.md).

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
- **UI Design Intelligence Skill Layer (V0.5.0)**: Eight design-language references, product-first design selection, mandatory anti-generic rules, foundational type/color/space/component systems, per-category composition recipes, a final eight-gate quality checklist, and a rendered-result inspection protocol — guidance for the host agent inside the user's own project, not a standalone builder.
- **Cross-Host Adapters & Honest Capability Disclosure**:
  - Native stdin/stdout JSON hook support via `axis hook --host <antigravity|claude|codex|cursor>`, plus multi-agent bounded contracts (`axis delegate`) and Git worktree isolation (`axis worktree`).

## UI Design Intelligence (V0.5.0)

AXIS carries a **progressive-disclosure UI Design Intelligence layer** inside the skill. When a supported coding agent builds a frontend, the skill guides it to understand the product, inspect the existing project, write a design brief, choose a composition that fits the category, build coherent type/color/space/component systems, and inspect the rendered result at four viewports — so interfaces look deliberately designed rather than generically AI-generated.

- **Design languages**: Skeuomorphism, Glassmorphism, Liquid Glass, Brutalism, Minimalism, Neo-Industrial, Swiss/Editorial, Retro-Futurism — each with its own reference (philosophy, typography, color, layout, surfaces, components, motion, responsive, accessibility, mistakes, checklist).
- **Selection that respects the product**: explicit user styles are preserved, existing design systems are extended, and unspecified cases are inferred from product + audience — never one template for everything.
- **Anti-generic rules are mandatory**: a catalog of 18 AI-UI clichés plus a four-question triage replaces template-like output with product-specific decisions.
- **Inspected, not assumed**: a 15-step workflow ends in reviewing real screenshots, and the quality checklist mirrors the 12 dimensions already inspected by `axis verify-visual`.
- **Portable guidance, no new product**: it upgrades the existing skill and adapters — it is not a standalone UI builder, design editor, or autonomous agent.

See [docs/UI_DESIGN_INTELLIGENCE.md](docs/UI_DESIGN_INTELLIGENCE.md) and the [reference index](skills/axis/references/README.md).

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

See [docs/QUICKSTART.md](docs/QUICKSTART.md), [docs/CLI_REFERENCE.md](docs/CLI_REFERENCE.md), [docs/GRAPH_MODEL.md](docs/GRAPH_MODEL.md), and [docs/HOST_COMPATIBILITY.md](docs/HOST_COMPATIBILITY.md) for complete usage guides. For frontend work, start with [docs/UI_DESIGN_INTELLIGENCE.md](docs/UI_DESIGN_INTELLIGENCE.md) and the [skill reference index](skills/axis/references/README.md); the latest changes are summarized in the [V0.5.0 release notes](docs/RELEASE_NOTES_V0_5_0.md).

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

# AXIS V2 — Real-World Development Benchmark

To rigorously test **AXIS V2 (`0.2.0`)** against ordinary prompt-only development on a commercial-scale engineering product, both arms received **the exact same single-paragraph prompt** ([shared-original-prompt.txt](docs/benchmark/v2/shared-original-prompt.txt), SHA-256 `D9363CEE6C0D9E69D1424A90390DF688E7C56FD47C6C777DC5D8699F320A5F1E`) with zero bullet checklists, zero component specs, and zero follow-up hints:

> *"Build ORBIT, a polished and advanced SaaS engineering operations platform for software development teams, from scratch using React, TypeScript, and Vite. It should feel like a complete commercial product rather than a basic dashboard or CRUD demo, with an intelligent command center, multiple workspaces, project management, engineering task tracking, Kanban boards, table and roadmap views, team workload management, activity feeds, notifications, global search, keyboard-accessible command navigation, settings, and meaningful engineering analytics. Create a cohesive and distinctive visual identity, thoughtful information architecture, professional typography, excellent spacing, sophisticated data visualization, intuitive navigation, and carefully designed desktop, tablet, and mobile experiences. All important controls and workflows must genuinely function, including creating, editing, deleting, searching, filtering, sorting, changing statuses and priorities, managing projects and milestones, and interacting with workspace and team information. Use realistic interconnected seed data, accurate dashboard calculations, persistent application state across refreshes, proper form validation, useful empty and error states, accessible interactions, and consistent reusable components. Build every important page as a complete experience rather than a placeholder, ensure the application runs reliably, and deliver a visually impressive, responsive, production-quality result that can be independently tested in a real browser."*

- **Arm A — Prompt-Only (`benchmark/v2/arm-a-prompt-only`)**: Executed in an isolated subagent (`361685c3-ab40-4634-9d27-9546168db09a`) restricted solely to its directory, without AXIS skills, graphs, or browser verification gates.
- **Arm B — AXIS V2 (`benchmark/v2/arm-b-axis`)**: Executed via `axis 0.2.0` (`init`, `analyze`, `run`, `architecture`, `inspect`, `task`, `recover`, `verify`, `verify-browser`, `evidence --verify-chain`, `audit`, `report`). Internally, AXIS decomposed the single paragraph into **`47` traceable `REQ-*` clauses**, identified **`7` domain entities**, synthesized **`10` routes & `10` `PageContract`s**, logged and recovered from `TS2882` via `axis recover`, enforced `8/8` passing Vitest unit tests + `0`-warning `oxlint`, verified all `10/10` pages across `1440px`/`768px`/`390px` viewports in headless Edge via `axis verify-browser`, and passed `axis audit` (`passed: true`, `47/47` verified).
- **Experimental Controls & Limitations**: Identical React/TypeScript/Vite/Node/Edge stack; Arm A was built and frozen before Arm B started; neither workspace read the other's source files; both frozen builds were evaluated by the exact same anonymized script ([evaluate_orbit.mjs](docs/benchmark/v2/acceptance-tests/evaluate_orbit.mjs)). Raw token usage is reported `NOT AVAILABLE` (Antigravity logs do not expose token counts); see [limitations.md](docs/benchmark/v2/limitations.md).

## Visual comparison

Screenshot evidence for the V2 run has been retired in favor of the newer V3 three-arm benchmark below; the V2 artifacts remain in the report and raw logs. See [docs/benchmark/v2/COMPARATIVE_REPORT.md](docs/benchmark/v2/COMPARATIVE_REPORT.md) for the measured Arm A vs Arm B results, and [docs/benchmark/v3/README.md](docs/benchmark/v3/README.md) for current screenshot evidence.

## Performance comparison

| Metric | Arm A (`Prompt-Only`) | Arm B (`AXIS V2`) |
|---|---:|---:|
| Verified requirements (`evaluate_orbit.mjs`) | **17 / 20** | **20 / 20** |
| Requirement coverage | **85.0%** | **100.0%** |
| Pages completed | **9 / 9 (`Tasks` unified)** | **10 / 10 (`PageContract`s)** |
| Functional workflows passed (`ORB-01..ORB-17`) | **17 / 17** | **17 / 17** |
| Browser checks passed (`18..20` engineering/runtime) | **0 / 3** | **3 / 3** |
| TypeScript result (`tsc --noEmit`) | **PASS** | **PASS** |
| Build result (`vite build`) | **PASS (`397ms`)** | **PASS (`272ms`)** |
| Critical defects | **1** (`ORB-19`: `404` console error) | **0** |
| Major defects | **2** (`ORB-18` `74px` tablet overflow, `ORB-20` no test/lint) | **0** |
| Responsive tests passed (`1440 / 768 / 390`) | **2 / 3 (FAIL at `768px`)** | **3 / 3 (`0px` overflow)** |
| Execution time | **652.0s (`10m 52s`)** | **838.4s (`13m 58s`)** |
| Agent interactions | Single subagent session | Coordinator CLI waves (`RUN-409615d72a22`) |
| Recovery events | `N/A` | **1 (`axis recover`)** |
| Runtime overhead | `N/A` | **+186.4s (+28.6% wall-clock)** |
| Unverified requirements | **3** (`ORB-18..20`) + `N/A` unit tests | **0 (`47/47` AXIS audit verified)** |

## Honest conclusion

Arm A demonstrated that ordinary prompting with a strong model already produces rich UI aesthetics and complete happy-path workflows (`17/20`, built 28.6% faster). However, stopping at `tsc --noEmit && vite build` left **three real defects undetected**: a **`74px` horizontal layout overflow at `768px` tablet width**, a **browser console `404` error**, and **zero automated unit tests or linter configuration**. By converting the same paragraph into `47` traced clauses, explicit `PageContract`s, mandatory `Vitest` + `0`-warning `oxlint` validation, and headless browser checks (`axis verify-browser`), **AXIS V2 achieved `20/20` (`100%`) with zero defects and a cryptographically verified `axis audit`**, trading `+186s` of runtime overhead for verified engineering reliability. See full artifacts in [docs/benchmark/v2/](docs/benchmark/v2/).

# AXIS V2.1 — Frontend Intelligence & Visual Quality Breakthrough

In V2.0, **AXIS** proved 100% requirement & functional reliability (`20/20`), yet visual inspection revealed Arm A looked more cohesive visually than Arm B ([V2_1_ROOT_CAUSE_REPORT.md](docs/V2_1_ROOT_CAUSE_REPORT.md)). **AXIS `v0.2.1`** fixes the root causes structurally inside the Rust engine:

1. **Domain-Adaptive Frontend Intelligence & Layered UI Graph (`axis-graph`)**: Synthesizes product-specific `FrontendIntelligenceProfile`s (`EngineeringOps`, `AnalyticsBi`, `DeveloperTool`, `MarketplaceCommerce`, `CrmWorkflow`, `PortfolioEditorial`, or `NonUiSystem`), dependency-ordered `ComponentHierarchySpec`s (`COMP-TOKENS` -> `COMP-SHELL` -> `COMP-PRIMITIVES` -> `COMP-CHARTS` -> `COMP-CARDS-TABLES`), and 12-field `PageQualityContract`s compiled as ordered execution waves (`NODE-DESIGN-TOKENS` -> `NODE-COMP-*` -> `NODE-TASK-*` -> `NODE-PAGE-*` -> `NODE-CRITIQUE-VISUAL`).
2. **Focused Execution Context (`axis task brief`)**: Delivers only the requirements, page quality contracts, component rules, prohibited anti-patterns, and acceptance conditions relevant to each ready node.
3. **Multi-Route Visual Observation, 12-Dimension Critique & Bounded Refinement Loop (`axis verify-visual`)**: Captures Desktop (`1440×1000`), Tablet (`768×1024`), and Mobile (`390×844`) views across routes, evaluates objective DOM/CSS telemetry across 12 UI dimensions (contrast, heading-to-body ratio, clipping, overflow, card `<select>` clutter, chart primitive variety, console/network errors), preserves per-iteration screenshots (`iter-1/`, `iter-2/`, ...), spawns traceable `NODE-DYN-*` corrective tasks, and blocks `axis audit` until resolved.

## Fresh V2.1 ORBIT Benchmark (`benchmark/v2.1/`)

Both isolated fresh builds (`benchmark/v2.1/arm-a-prompt-only` vs `benchmark/v2.1/arm-b-axis`) received the **exact same single-paragraph prompt** (`sha256: D9363CEE...`) and were evaluated identically by [evaluate_orbit_v2_1.mjs](docs/benchmark/v2.1/logs/evaluate_orbit_v2_1.mjs):

| Metric | Arm A (`Prompt-Only V2.1`) | Arm B (`AXIS V2.1`) |
| --- | ---: | ---: |
| Console / 404 errors | **1** (`404 Not Found`) | **0** |
| Horizontal overflow (`1440px` / `768px` / `390px`) | `0px` / `0px` / **63px FAIL** | **`0px` / `0px` / `0px`** |
| Lowest WCAG text contrast / low-contrast nodes | **2.15:1** (`12–26` nodes/view) | **`4.35:1–7.27:1`** (`0` nodes) |
| Clipped headings/controls (`scrollWidth > clientWidth`) | `1` (`Analytics`) | **`0` across all 8 views** |
| Raw `<select>` clutter inside Kanban cards | **18** | **`0`** (clean cards + drawer) |
| Command Center SVG visualizations | **0** | **6** (`Sparklines` + `BurndownAreaChart` + `Donut`) |
| Analytics SVG visualizations | **1** (`12 rects`, `0` curves) | **4** (`16 rects` + `16 curves/circles`) |
| Command Center heading/body ratio | `1.50x` (`24px`/`16px`) | **`1.95x`** (`27.3px`/`14px`) |
| Unit tests & lint | `9/9` Vitest, `0` warn (`eslint`) | `9/9` Vitest, `0` warn (`oxlint`) |
| Traceable requirements & anchored audit | `N/A` | **`47 / 47` (`axis audit passed: true`, 22 records)** |

Screenshot evidence for the V2.1 run has been retired in favor of the V3 benchmark below. Complete measured data, refinement artifacts (JSON) and honest limitations remain in [docs/benchmark/v2.1/REPORT.md](docs/benchmark/v2.1/REPORT.md).

# AXIS V3 — Three-Arm UI Benchmark (Prompt-Only vs. Looping vs. Looping + AXIS)

V3 tests whether the V0.3.0 UI Design Intelligence layer changes real output. All three arms received the **same prompt** (ATLAS, an engineering operations command center in plain HTML/CSS/JS with localStorage persistence and full CRUD) and were rendered and measured by the **same Playwright harness** at `1440×1000`, `768×1024`, and `390×844` across four routes. The only variable is method:

- **Arm A — normal prompting**: one pass, no design references, no critique loop.
- **Arm B — looping**: render → generic self-critique → fix, three cycles, without AXIS.
- **Arm C — looping + AXIS V0.3.0**: filled design brief (neo-industrial language, type/color/chart budgets, per-route composition), then the same render → 12-dimension critique → fix loop.

| Metric (measured, not estimated) | A — normal | B — looping | C — AXIS |
| --- | ---: | ---: | ---: |
| Max horizontal overflow (3 viewports) | 0 px | 0 px | **0 px** |
| Low-contrast text nodes / worst ratio | 12 / **2.62:1** | 0 / 5.02:1 | **0 / 5.18:1** |
| Distinct font families | 1 | 1 | **3** |
| Max SVG charts per view | 1 | 3 | **8** (4 idioms) |
| H1 ÷ body type scale | 1.71× | 1.86× | **3.4×** |
| Console errors | 0 | 0 | **0** |
| Functional checks (create/search/status/delete/persist) | 5/5 | 5/5 | **5/5** |

**Honest reading:** this is a single-agent *process* comparison; metrics are proxies. Arm C's measurable wins are typography diversity, chart-idiom breadth, information architecture (ranked risk register, portfolio health, derived due-week panels) and type-scale hierarchy. Screenshots, per-iteration evidence, raw metrics, and limitations: [docs/benchmark/v3/README.md](docs/benchmark/v3/README.md) · [methodology](benchmark/v3/methodology.md) · [Arm B log](benchmark/v3/arm-b-looping/iterations.md) · [Arm C log](benchmark/v3/arm-c-axis/iterations.md).

# AXIS V0.5.0 — Final UI Design Skill Refinement

V0.5.0 completes the UI Design Intelligence mode. The skill was refined, not replaced: `SKILL.md` and its references now enforce **per-category composition**, **designed mobile/tablet layouts**, **a final design-quality checklist**, and a **browser-verified refinement loop** — with the completion rule that a screenshot that was captured is not a screenshot that was inspected.

## What changed in the skill

- **Final Design Quality Checklist** (`references/design-quality-checklist.md`): eight gates — DESIGN, TYPOGRAPHY, LAYOUT, COMPONENTS, RESPONSIVENESS, FUNCTIONALITY, ACCESSIBILITY, FINAL QUALITY — applied before any UI task is called done.
- **Page composition recipes** (`references/page-composition-recipes.md`): a composition contract per product category, so dashboards stop defaulting to sidebar + four stat cards and marketing/marketplace/editorial pages get their own spine.
- **Design brief template** (`references/design-brief-template.md`): product understanding → design spine → foundations → composition contract → components → interaction/a11y → verification plan, written before code.
- **Quality budgets** (`references/quality-budgets.md`): target sizes (44×44), contrast floors, type-scale ratio, font/chart budgets, and the 320 px narrow viewport as a first-class check.
- **Interaction & accessibility + content/microcopy references**: states, focus traps, Escape/restore-focus, reduced motion, empty/loading/error, and copy that belongs to the product.
- **Visual verification protocol**: multi-route capture at 1440/768/390 + 320, genuine inspection of every shot, corrective edits, and re-capture.
- **Final UI mode policy**: the UI mode is complete; subsequent work is maintenance and evidence, not a redesign of the Rust runtime.

Root causes and the audit that motivated each change are in [docs/V0_5_ROOT_CAUSE_REPORT.md](docs/V0_5_ROOT_CAUSE_REPORT.md).

## Six applications × three arms (measured, V0.5.0)

Same six prompts, equalised conditions (plain HTML/CSS/JS, shared contract, 1440/768/390/320, real browser capture). The only variable is method:

| Arm | Method |
| --- | --- |
| **A — one pass** | One build, no design references, no critique loop. |
| **B — looping** | Render → generic self-measure → fix, up to three cycles, without AXIS. |
| **C — looping + AXIS V0.5.0** | Arm B's loop plus the design brief, category composition recipes, final quality checklist and inspected captures. |

| App (category) | Contrast A/B/C | Small targets A/B/C | H1/body A/B/C | Fonts A/B/C | Max SVG A/B/C | Functional |
| --- | --- | --- | --- | --- | --- | --- |
| Developer platform | 6.78/6.06/**7.22** | 10/2/**0** | 2.00/2.00/**2.40** | 1/1/**2** | 1/1/**2** | 7/7 all |
| Operations dashboard | 5.09/4.91/**5.78** | 21/14/**0** | 2.14/2.14/**2.62** | 1/1/**2** | 1/1/0 | 7/7 all |
| Marketplace | 5.04/5.75/**5.85** | 16/9/**0** | 2.93/2.71/**2.93** | 2/2/2 | 0/0/0 | 7/7 all |
| Creative app | 6.17/6.10/**7.07** | 83/81/**0** | 2.14/2.00/**2.90** | 2/1/**2** | 0/0/0 | 7/7 all |
| Editorial site | 6.57/5.37/**6.76** | 16/4/**0** | **3.11**/2.93/2.80 | 2/1/1 | 1/**6**/0 | 7/7 all |
| Analytics product | 4.74/4.69/**5.56** | 5/4/**0** | 2.14/2.00/**2.62** | 1/1/**2** | 1/1/0 | 7/7 all |

**Arm A vs B vs C, honestly.** A and B are real baselines, not strawmen: both finished at 0 px overflow and 7/7 functional checks, and B genuinely improved on A in marketplace contrast (5.04 → 5.75), editorial SVG variety (1 → 6) and touch targets in all six apps. What neither A nor B achieved was a single undersized target (A leaves 2–83, B leaves 2–81) or Arm C's contrast floor, which is the best of the three arms in all six apps. C's type scale is larger than both baselines in four of six apps (equal in marketplace, intentionally smaller in editorial). The honest summary is not "AXIS makes it work" — the baselines work — but "AXIS makes small screens, target size and type hierarchy hold up repeatably."

Overflow is saturated at 0 for all 18 builds because every arm was measured and corrected within its loop; it no longer separates methods, only measured builds from unmeasured ones.

## Evidence

The screenshots and `metrics.json` for every app, arm and viewport are committed under `docs/benchmark/v0.5/screenshots/<app>/arm-{a,b,c}/`. Representative Arm C captures (text links, not embeds): [developer desktop](docs/benchmark/v0.5/screenshots/developer-platform/arm-c/overview-desktop.png) · [developer mobile](docs/benchmark/v0.5/screenshots/developer-platform/arm-c/overview-mobile.png) · [operations desktop](docs/benchmark/v0.5/screenshots/operations-dashboard/arm-c/queues-desktop.png) · [operations mobile](docs/benchmark/v0.5/screenshots/operations-dashboard/arm-c/queues-mobile.png) · [marketplace desktop](docs/benchmark/v0.5/screenshots/marketplace/arm-c/browse-desktop.png) · [marketplace mobile](docs/benchmark/v0.5/screenshots/marketplace/arm-c/browse-mobile.png) · [creative desktop](docs/benchmark/v0.5/screenshots/creative-app/arm-c/board-desktop.png) · [creative mobile](docs/benchmark/v0.5/screenshots/creative-app/arm-c/sequence-mobile.png) · [editorial desktop](docs/benchmark/v0.5/screenshots/editorial-site/arm-c/front-desktop.png) · [editorial mobile](docs/benchmark/v0.5/screenshots/editorial-site/arm-c/front-mobile.png) · [analytics desktop](docs/benchmark/v0.5/screenshots/analytics-product/arm-c/overview-desktop.png) · [analytics mobile](docs/benchmark/v0.5/screenshots/analytics-product/arm-c/retention-mobile.png).

Each app carries a `DESIGN-BRIEF.md`, a build/inspection log (`iterations.md` with measured cycles and honest weaknesses), and `metrics.json` per arm under `docs/benchmark/v0.5/screenshots/`.

## Lessons

1. **A brief before code changes the output.** Writing the product understanding, spine and composition contract first eliminated "generic purple dashboard" drift without adding decoration.
2. **Mobile composition is a design decision, not a CSS media query.** Arm C apps render different structures on mobile (drawer nav, bottom-sheet dialogs, ticket stubs instead of tables, 2-col catalogues) rather than shrinking the desktop layout.
3. **Inspection must be real.** Recapturing after edits caught defects that the first screenshots already contained: 43.2 px chips, inherited field colours at 1.08:1, a heat table forcing 188 px of page overflow, and dates wrapping into two lines.
4. **Metrics saturate — keep the honest ones.** Overflow hit 0 everywhere; touch targets and contrast floors remained discriminating and were the differences the checklist actually produced.

**Honest reading:** this is a single-agent process comparison with proxy metrics; aesthetics are judged from screenshots, not by users. Full method, per-app tables, definitions and limitations: [docs/benchmark/v0.5/README.md](docs/benchmark/v0.5/README.md) · [methodology](benchmark/v0.5/methodology.md) · [root-cause report](docs/V0_5_ROOT_CAUSE_REPORT.md).

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Dharm Patel.

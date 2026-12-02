---
name: axis
description: Graph-guided, requirement-traceable, adaptive coding-agent execution system (V2). Use when planning, designing, implementing, verifying (including browser/visual verification), recovering, or auditing software projects under traceable requirements, architectural design contracts, strict scope bounds, and fresh evidence gates.
---

# AXIS V2 — Intelligence, Design Contracts, Execution Depth & Verification

AXIS separates **host LLM reasoning and editing** from **deterministic runtime authority** (`axis` CLI + SQLite graph/architecture/evidence ledger). Never confuse a page existing with a page functioning cleanly, or file edits (`COMPLETED`) with fresh verified completion (`VERIFIED`).

## Core V2 Execution Lifecycle

```text
PROMPT -> ANALYZE (+ INTELLIGENCE) -> REQUIREMENTS -> GRAPH (+ ARCHITECTURE & DESIGN CONTRACT) -> PLAN -> EXECUTE -> OBSERVE -> EVALUATE -> ADAPT -> VERIFY (+ BROWSER & VISUAL) -> AUDIT -> REPORT
```

1. **Preserve Prompt & Extract V2 Intelligence**:
   - Run `axis init`, `axis analyze --prompt-file <file>`, and `axis run --prompt-file <file> --mode implement`.
   - AXIS preserves the verbatim prompt (SHA-256), extracts explicit/strongly-implied/inferred/ambiguous requirements with exact source spans, identifies entities & workflows, and compiles the 5-dimension `UnifiedGraph`.
2. **Inspect Synthesized Architecture & Design Contract**:
   - Run `axis --json architecture --repo .` before writing UI or backend code.
   - Review `intelligence` (entities, relationships, workflows), `architecture` (shell, routes, state/persistence, validation, breakpoints), and `design_contract` (`PageContract`s, required controls, empty/error states, visual/interaction criteria, and revisable inferred decisions).
3. **Resolve Ambiguity / Approval Gates Explicitly**:
   - If `NODE-HUMAN-APPROVAL` is `BLOCKED`, never silently guess user mandates — approve cleanly via `axis approve --node-id NODE-HUMAN-APPROVAL --note "<decision>"`.
4. **Ground & Drive Graph Waves**:
   - Run `axis inspect . --incremental` before mutating files.
   - Drive ready waves with `axis task start --all-ready` and `axis task complete --all-running`.
5. **Enforce Engineering Depth (No Placeholder Pages)**:
   - Every page in `design_contract.pages` must implement real application state, validation, empty/error handling, referential integrity, keyboard accessibility (`Escape` / command navigation), and responsive behavior (`1440x1000`, `768x1024`, `390x844`).
   - Write real automated unit tests (`vitest`, `cargo test`, `pytest`, etc.) covering domain state, calculations, filters, sorting, and invalid/corrupted persistence.
6. **Independent CLI + Browser + Visual Verification**:
   - Run unit tests, zero-warning lint, strict TypeScript/compiler checks, and production builds via `axis verify`.
   - For web applications, serve the built app cleanly and run `axis verify-browser --repo . --url <url>` to validate live routes, non-empty page depth, interactive controls, responsive overflow, console errors, network/asset errors, and screenshots (`VERIF-BROWSER` & `VERIF-VISUAL`).
7. **Diagnose Before Retrying & Pass Final Audit**:
   - Use `axis recover --node-id <ID> ...` whenever a build/test/browser check fails.
   - Mutating source files after verification automatically invalidates stale evidence — re-run `axis verify` and `axis verify-browser` after the final fix, then pass `axis audit` (`passed: true`) + `axis evidence --verify-chain` (`valid: true, anchor_matched: true`).

## Detailed References

- Lifecycle & planning modes (`DIRECT` / `COMPACT` / `DEEP` / `REPLAN`): [references/lifecycle.md](references/lifecycle.md)
- Five-dimension unified graph (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`): [references/graph-model.md](references/graph-model.md)
- Evidence chain, freshness & completion gates: [references/verification.md](references/verification.md)
- Failure fingerprinting, retry differentiation & graph evolution: [references/recovery.md](references/recovery.md)

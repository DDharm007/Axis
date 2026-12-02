# AXIS Quickstart

This walkthrough guides a tracked change from natural-language prompt to verified completion.

## 1. Initialize & Check Environment

```bash
axis doctor --repo .
axis init --repo .
```

## 2. Inspect Repository Context

Inspect languages, package managers, entry points, test suites, instruction files, and git status:

```bash
axis inspect . --incremental
```

## 3. Analyze Requirements Before Committing to Edits

Decompose a natural-language prompt into explicit/implicit `REQ-NNN` clauses, dependency links, conflicts, ambiguities, and planning mode recommendation:

```bash
axis analyze --repo . --prompt "Implement rate limiter in src/limit.rs. Do not modify src/billing.rs. Verify unit tests pass."
```

## 4. Start a Tracked Execution Run

Compile the five-dimension unified graph (`Requirement`, `Dependency`, `Execution`, `Context`, `Verification`), preserve the verbatim prompt SHA-256, and select an adaptive planning depth:

```bash
axis --json run --repo . \
  --prompt "Implement rate limiter in src/limit.rs. Do not modify src/billing.rs. Verify unit tests pass." \
  --mode implement \
  --allowed-scope src/ \
  --forbidden-scope src/billing.rs
```

Visualize the compiled graph in ASCII or Mermaid:

```bash
axis graph show --repo . --format mermaid
axis graph validate --repo .
```

## 5. Schedule & Complete Tasks

Fetch the next dependency-satisfied task contract, claim execution, and record completion (`COMPLETED`, never auto-verified):

```bash
axis task next --repo .
axis task start --repo . --node-id NODE-CHK-START
axis task complete --repo . --node-id NODE-CHK-START --summary "inspected target modules"
```

## 6. Recover From Failures Without Blind Retries

If a command or test fails, log the failure and diagnose before retrying:

```bash
axis recover --repo . --node-id NODE-TASK-001 \
  --action "cargo test" \
  --error "unresolved import crate::limit" \
  --diagnosis "missing module export in src/lib.rs" \
  --strategy "export pub mod limit before re-running tests"
```

## 7. Verify Independently & Audit Completion

Run an owned validator via direct argv, confirm external anchor chain integrity, and run the final completion audit:

```bash
axis verify --repo . -- cargo test
axis evidence --repo . --verify-chain
axis audit --repo .
axis report --repo .
```

## 8. Frontend Work: Apply UI Design Intelligence

When the task involves building or improving a frontend, follow the skill's UI Design Intelligence workflow (`skills/axis/references/implementation-workflow.md`):

1. Understand the product and inspect the existing project before choosing a direction.
2. Load only the needed references — `design-language-selection.md`, the chosen language, and always `anti-generic-ui.md` (see `skills/axis/references/README.md`).
3. After rendering, run `axis verify-visual` and review the `visual-quality-checklist.md` (the same 12 dimensions) before claiming completion.

See [UI_DESIGN_INTELLIGENCE.md](UI_DESIGN_INTELLIGENCE.md) for the full guide.

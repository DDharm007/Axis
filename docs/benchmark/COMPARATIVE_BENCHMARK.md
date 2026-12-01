# Real-World Comparative Benchmark: Prompt-Only vs AXIS

Date: `2026-12-02`  
Target Application: **TaskFlow** (React + TypeScript + Vite + CSS project & task manager)  
AXIS Binary: `axis 0.1.0`  
Model: Gemini 4 Hydrogen (Antigravity environment)

---

## 1. Objective & Experimental Controls

This benchmark compares building the exact same non-trivial web application (**TaskFlow**) twice in isolated directories:
- **Arm A (`benchmark/prompt-only`)**: Ordinary natural-language coding-agent prompting without AXIS.
- **Arm B (`benchmark/axis`)**: Executed using `skills/axis/SKILL.md` and the compiled Rust runtime (`target/release/axis.exe`).

Fairness controls kept identical:
- **Identical specification**: [docs/benchmark/shared_prompt.md](shared_prompt.md) (`2,063` bytes, SHA-256 `ac56995ec18d175e80878e4950552b9a8237806f409ee979be9d1dc0da806f94`).
- **Identical stack & runtime**: Node `v24.21.0`, npm `11.19.0`, React `^19.3.1`, TypeScript `~7.0.2`, Vite `^8.4.0`, `lucide-react` `^1.85.0`, `oxlint` `^1.94.0`.
- **Strict isolation**: Separate workspace directories; neither arm read the other's source files; both frozen before running the independent Playwright acceptance suite.
- **Environment note**: Subagent execution initially hit a `429 RESOURCE_EXHAUSTED` quota limit after Arm A had scaffolded Vite + base utilities/seed data and Arm B had run `axis init`. Both arms were completed straightforwardly in the main session without copying code across directories or altering AXIS Rust code to favor Arm B.

---

## 2. Shared Application Prompt

Verbatim specification stored in [shared_prompt.md](shared_prompt.md):
- **1. Dashboard**: Overview of total projects, total tasks, completed tasks, pending tasks, overdue tasks, progress indicators, recently updated projects, upcoming deadlines.
- **2. Project management**: Create/edit/delete project with confirmation, assign color, set descriptions and deadlines, display completion progress.
- **3. Task management**: Create/edit/delete tasks, title & description, priority (`Low`, `Medium`, `High`), status (`Todo`, `In Progress`, `Completed`), due dates, assign to projects, mark completed.
- **4. Task organization**: Search tasks, filter by status/priority/project, sort by due date and priority, display overdue tasks correctly.
- **5. Persistence**: Survive page refresh locally, prevent accidental data loss, handle empty and invalid states.
- **6. Interface**: Modern SaaS design, responsive desktop/tablet/mobile layouts, accessible labels & keyboard navigation, loading/empty/error states.
- **7. Initial data**: Realistic sample projects and tasks exercising search, filtering, priority, completion, and overdue states.

---

## 3. How AXIS Converted the Prompt & Executed Arm B

1. **Prompt Preservation & Analysis (`axis analyze`)**:
   - Saved verbatim prompt (`2,063` bytes, SHA-256 `ac56995ec18d175e80878e4950552b9a8237806f409ee979be9d1dc0da806f94`) in [logs/axis_analyze.json](logs/axis_analyze.json).
   - Decomposed the specification into **`62` `REQ-NNN` clauses** with byte/line spans and **zero silent drops**.
   - Automatically flagged **`1` ambiguity** on `REQ-060`: `"vague qualifier 'appropriate' lacks measurable criteria"` (`"CSS (or an appropriate styling library already available in the environment)"`).
2. **Five-Dimension Graph Compilation (`axis run`)**:
   - Selected **`DEEP`** planning mode (`"Selected DEEP planning due to complexity/risk factors (high-requirement-count, broad-dependency-fanout)."`).
   - Compiled **`69` execution nodes**, **`5` context items**, **`1` verification node (`VERIF-001`)**, and **`256` edges** ([logs/axis_run.json](logs/axis_run.json), [logs/axis_graph.json](logs/axis_graph.json), [logs/axis_graph.mmd](logs/axis_graph.mmd)).
3. **Observed Runtime Behavior & Genuine Limitation**:
   - Grounded (`NODE-CHK-START`) and confirmed planning gate (`NODE-PLAN-DECISION`) cleanly via `axis task start` / `axis task complete`.
   - Because `REQ-060` flagged an ambiguity, AXIS placed `NODE-HUMAN-APPROVAL` in `BLOCKED` state directly upstream of `NODE-COND-SCOPE`. `axis task next` then returned `null` because **`axis v0.1.0` does not yet ship an `axis approve` CLI subcommand to unblock `HUMAN_APPROVAL` gates interactively**.
   - **Verification & Audit**: `axis verify --validator-id ts-and-vite-build -- cmd /C "npx tsc --noEmit && npm run build"` executed independently in `11,492 ms`, recorded `EVID-f4f4d7c0adf9` (`PASS`, `FRESH`, hash chain `valid=true`, external anchor `anchor_matched=true` in [logs/axis_evidence.json](logs/axis_evidence.json)). `axis audit` exited `1` (`passed: false` in [logs/axis_audit.json](logs/axis_audit.json)) because `62` requirements remained downstream of the unapproved `HUMAN_APPROVAL` node — demonstrating that AXIS strictly refused to mark unapproved work `VERIFIED`.

---

## 4. Independent Acceptance Test Results (Headless Microsoft Edge via Playwright)

Both frozen applications were served via `vite preview` and tested identically using `evaluate_arm.mjs`:

| ID | Acceptance Check | Arm A (`prompt-only`) | Arm B (`axis`) | Evidence |
| --- | --- | --- | --- | --- |
| `ACC-01` | Dashboard counts populated & consistent (`completed + pending == total`, `overdue >= 1`) | **PASS** (`4P / 14T / 4C / 10Pend / 2Over`) | **PASS** (`4P / 8T / 2C / 6Pend / 2Over`) | [eval_prompt_only.json](logs/eval_prompt_only.json), [eval_axis.json](logs/eval_axis.json) |
| `ACC-02` | Recently updated projects, upcoming deadlines, accessible progressbar | **PASS** (`29%`) | **PASS** (`25%`) | Playwright DOM check |
| `ACC-03` | Project creation validates blank name & saves color/deadline | **PASS** | **PASS** | Playwright DOM check |
| `ACC-04` | Project edit, delete cancel, and confirmed delete | **PASS** | **PASS** | Playwright `alertdialog` |
| `ACC-05` | Task creation validates blank title & saves priority/status/due date | **PASS** | **PASS** | Playwright `[role="dialog"]` |
| `ACC-06` | Task edit & completion checkbox toggle | **PASS** | **PASS** | Playwright checkbox toggle |
| `ACC-07` | Search, combined filters (status + priority), overdue toggle, sort, empty state | **PASS** | **PASS** | Playwright filter toolbar |
| `ACC-08` | Task persists across full `page.reload()` and deletes cleanly | **PASS** | **PASS** | Playwright `localStorage` |
| `ACC-09` | Zero horizontal overflow on Desktop (`1440`), Tablet (`768`), Mobile (`390`) + mobile drawer | **PASS** | **PASS** | `scrollWidth <= innerWidth + 2` |
| `ACC-10` | Zero browser console errors & zero uncaught page errors | **PASS** (`0` errors) | **FAIL** (`1` console error: `404 Not Found` for missing `/favicon.ico`) | Headless Edge console listener |

---

## 5. Comparative Metrics Summary

| Metric | Arm A (`Prompt-Only`) | Arm B (`AXIS`) | Notes / Source |
| --- | ---: | ---: | --- |
| Playwright checks passed | **10 / 10 (100.0%)** | **9 / 10 (90.0%)** | Calculated from raw logs |
| TypeScript (`tsc --noEmit`) | **PASS** | **PASS** | Observed CLI exit `0` |
| Production build (`vite build`) | **PASS (`558ms`)** | **PASS (`534ms`)** | Observed Vite output |
| Linter (`oxlint`) | **PASS (`0 err, 3 warn`)** | **PASS (`0 err, 0 warn`)** | Arm A had `set-state-in-effect` warnings |
| Console / runtime errors | **0** | **1 (`404 /favicon.ico`)** | Arm B omitted favicon link in `index.html` |
| Main-session duration | **123.9s** (resumed) | **222.3s** (full) | Wall-clock timestamps (`results.json`) |
| Token usage | `NOT AVAILABLE` | `NOT AVAILABLE` | Host did not expose per-subagent tokens |
| Requirements traced & mapped | `N/A (0)` | **`62 / 62 (100%)`** | `axis_audit.json` (`0` unmapped) |
| Execution graph nodes / edges | `N/A` | **`69` nodes / `256` edges** | `axis_report.json` |
| Evidence ledger & external anchor | `N/A` | **`valid=true, anchor_matched=true`** | `axis_evidence.json` (`11,492 ms` verifier) |
| Final AXIS completion audit | `N/A` | **`BLOCKED (passed=false)`** | Blocked on `REQ-060` `HUMAN_APPROVAL` |

---

## 6. Screenshot Inventory

All 10 screenshots captured from live headless Microsoft Edge sessions on frozen builds:
- Desktop (`1440x1000`):
  - `docs/benchmark/screenshots/{prompt-only,axis}/dashboard-desktop.png`
  - `docs/benchmark/screenshots/{prompt-only,axis}/projects-desktop.png`
  - `docs/benchmark/screenshots/{prompt-only,axis}/tasks-desktop.png`
  - `docs/benchmark/screenshots/{prompt-only,axis}/task-dialog-desktop.png`
- Mobile (`390x844`):
  - `docs/benchmark/screenshots/{prompt-only,axis}/dashboard-mobile.png`

---

## 7. Honest Conclusions & Limitations

1. **Where Prompt-Only performed better**: Zero runtime CLI overhead, faster raw delivery, and **`10/10` (100%)** Playwright acceptance checks (avoiding Arm B's `/favicon.ico` 404 console error).
2. **Where AXIS performed better**: Zero-silent-drop traceability across `62` requirements (`256` graph edges), automatic detection of the underspecified `"appropriate styling library"` clause (`REQ-060`), tamper-evident externally anchored build/typecheck proof (`EVID-f4f4d7c0adf9`), and `0` `oxlint` warnings.
3. **What AXIS `v0.1.0` still needs**:
   - An interactive **`axis approve` / `axis resolve-ambiguity`** CLI command so `NODE-HUMAN-APPROVAL` gates can be cleared by the developer without stalling downstream `axis task next` scheduling.
   - Smarter Markdown heading/number tokenization in `axis-requirements` so `"1. Dashboard"` isn't split at `. ` into two synthetic clauses (`"**1."` and `"Dashboard**"`).
   - A dedicated runtime test/browser verification step inside `axis verify` (catching runtime 404 console errors that static `tsc && vite build` cannot detect).

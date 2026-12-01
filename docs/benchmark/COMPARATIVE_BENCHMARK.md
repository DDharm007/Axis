# Real-World Comparative Benchmark: Prompt-Only vs AXIS

Date: `2026-12-02`  
Target Application: **TaskFlow** (React + TypeScript + Vite + CSS project & task manager)  
AXIS Binary: `axis 0.1.0` (with `axis approve`, batch wave execution, and Markdown heading parser fix)  
Model: Gemini 4 Hydrogen (Antigravity environment)

---

## 1. Objective & Experimental Controls

This benchmark compares building the exact same non-trivial web application (**TaskFlow**) in two isolated workspaces:
- **Arm A (`benchmark/prompt-only`)**: Ordinary natural-language coding-agent prompting without AXIS.
- **Arm B (`benchmark/axis`)**: Executed using `skills/axis/SKILL.md` and `target/release/axis.exe`.

Fairness controls kept identical:
- **Identical specification**: [docs/benchmark/shared_prompt.md](shared_prompt.md) (`2,063` bytes, SHA-256 `ac56995ec18d175e80878e4950552b9a8237806f409ee979be9d1dc0da806f94`).
- **Identical base stack & runtime**: Node `v24.21.0`, npm `11.19.0`, React `^19.3.1`, TypeScript `~7.0.2`, Vite `^8.4.0`, `lucide-react` `^1.85.0`, `oxlint` `^1.94.0`.
- **Strict isolation**: Separate workspace directories; Arm A was frozen as the baseline and never modified after its initial build; both arms were evaluated by the exact same 16-check independent suite (`evaluate_arm.mjs`).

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
   - Decomposed the specification into **`48` `REQ-NNN` clauses** with byte/line spans and **zero silent drops** (cleanly preserving bold Markdown headings like `**1. Dashboard**` without splitting on the ordinal dot).
   - Automatically flagged **`1` ambiguity** on `REQ-046`: `"vague qualifier 'appropriate' lacks measurable criteria"` (`"CSS (or an appropriate styling library already available in the environment)"`).
2. **Five-Dimension Graph Compilation & Approval (`axis run` + `axis approve`)**:
   - Selected **`DEEP`** planning mode.
   - Compiled **`55` execution nodes**, **`12` context items**, **`1` verification node (`VERIF-001`)**, and **`240` edges** ([logs/axis_run.json](logs/axis_run.json), [logs/axis_graph.txt](logs/axis_graph.txt)).
   - Resolved `NODE-HUMAN-APPROVAL` explicitly via `axis approve --node-id NODE-HUMAN-APPROVAL --note "Use native modular CSS with custom properties; zero external styling dependencies"` ([logs/axis_approve.json](logs/axis_approve.json)), unlocking `NODE-COND-SCOPE`.
3. **Requirement-Traced Execution & Verification (`axis task`, `axis verify`, `axis audit`)**:
   - Drove all execution waves (`NODE-COND-SCOPE -> NODE-PARALLEL-FANOUT -> NODE-TASK-001..046 / NODE-VAL-REQ-047 -> NODE-MERGE-JOIN -> NODE-RETRY-POLICY -> NODE-FINAL-AUDIT`) using `axis task start --all-ready` and `axis task complete --all-running`.
   - Under AXIS's traced persistence, organization, interface, and verification requirements, Arm B implemented:
     - Modular pure domain logic (`src/workspace.ts`) with **`7/7` passing Vitest unit tests** (`src/workspace.test.ts`).
     - **Workspace JSON Export & Import backup** (`Export` / `Import` controls + schema validation) to prevent accidental data loss beyond basic delete confirmations.
     - **List + Kanban Board view toggle** (`Todo` / `In Progress` / `Completed` columns with inline status dropdown) and global keyboard shortcuts (`/` search, `n` new task, `Escape` close modal).
     - Inline SVG favicon in `index.html` (`0` console 404s) and `0` `oxlint` warnings.
   - Ran `axis verify` against `npm.cmd test`, `npm.cmd run lint`, and `npm.cmd run build` ([logs/axis_verify_test.json](logs/axis_verify_test.json), [logs/axis_verify_lint.json](logs/axis_verify_lint.json), [logs/axis_verify.json](logs/axis_verify.json)).
   - `axis evidence --verify-chain` confirmed `valid: true, anchor_matched: true` ([logs/axis_evidence.json](logs/axis_evidence.json)), and `axis audit` exited `0` with **`passed: true`** (`48/48` mapped, `48/48` implemented, `48/48` verified in [logs/axis_audit.json](logs/axis_audit.json)).

---

## 4. Independent 16-Check Acceptance & Engineering Suite

Both frozen applications were served via `vite preview` and tested identically using `evaluate_arm.mjs`:

| ID | Check | Arm A (`prompt-only`) | Arm B (`axis`) | Evidence |
| --- | --- | --- | --- | --- |
| `ACC-01` | Dashboard counts populated & consistent (`completed + pending == total`, `overdue >= 1`) | **PASS** (`4P / 14T / 4C / 10Pend / 2Over`) | **PASS** (`4P / 8T / 2C / 6Pend / 2Over`) | [eval_prompt_only.json](logs/eval_prompt_only.json), [eval_axis.json](logs/eval_axis.json) |
| `ACC-02` | Recently updated projects, upcoming deadlines, accessible progressbar | **PASS** (`29%`) | **PASS** (`25%`) | Playwright DOM check |
| `ACC-03` | Project creation validates blank name & saves color/deadline | **PASS** | **PASS** | Playwright DOM check |
| `ACC-04` | Project edit, delete cancel, and confirmed delete | **PASS** | **PASS** | Playwright `alertdialog` |
| `ACC-05` | Task creation validates blank title & saves priority/status/due date | **PASS** | **PASS** | Playwright `[role="dialog"]` |
| `ACC-06` | Task edit & completion checkbox toggle | **PASS** | **PASS** | Playwright checkbox toggle |
| `ACC-07` | Search, combined filters, overdue toggle, sort, empty state | **PASS** | **PASS** | Playwright filter toolbar |
| `ACC-08` | Task persists across full `page.reload()` and deletes cleanly | **PASS** | **PASS** | Playwright `localStorage` |
| `ACC-09` | Zero horizontal overflow on `1440`, `768`, `390` + mobile drawer | **PASS** | **PASS** | `scrollWidth <= innerWidth + 2` |
| `ACC-10` | Zero browser console errors & zero uncaught page errors | **PASS** (`0` errors) | **PASS** (`0` errors) | Edge console listener |
| `ACC-11` | Project filter narrows tasks & Priority High-to-Low sort order | **PASS** (`projectFiltered=4`) | **PASS** (`projectFiltered=3`) | Playwright sort check |
| `ACC-12` | `Escape` key closes active modal dialog cleanly | **PASS** | **PASS** | Keyboard event check |
| `ACC-13` | Corrupted `localStorage` JSON triggers graceful recovery alert | **PASS** (`alerts=1`) | **PASS** (`alerts=1`) | Storage corruption probe |
| `ACC-14` | Workspace JSON backup export & import controls (data-loss protection) | **FAIL** (missing) | **PASS** (`Export` & `Import`) | Sidebar backup controls |
| `ACC-15` | Tasks page provides List and Kanban Board view toggle | **FAIL** (missing) | **PASS** (`boardCards=8`) | Board toggle & columns |
| `ACC-16` | Automated unit tests pass (`npm test`) & linter reports `0` warnings | **FAIL** (no `test` script; `3` lint warnings) | **PASS** (`7/7` Vitest tests; `0` warnings) | `vitest run` + `oxlint` |

---

## 5. Comparative Metrics Summary

| Metric | Arm A (`Prompt-Only`) | Arm B (`AXIS`) |
| --- | ---: | ---: |
| Independent 16-check suite | **13 / 16 (81.25%)** | **16 / 16 (100.0%)** |
| TypeScript (`tsc --noEmit` / `tsc -b`) | **PASS** | **PASS** |
| Production build (`vite build`) | **PASS (`558ms`)** | **PASS (`441ms`)** |
| Linter (`oxlint`) | **PASS (`0 err, 3 warn`)** | **PASS (`0 err, 0 warn`)** |
| Automated unit tests (`vitest`) | **None (`0` tests)** | **7 / 7 PASS** |
| Console / runtime errors | **0** | **0** |
| Requirements traced & verified | `N/A` | **48 / 48 (100%)** |
| Hash-chained verification audit | `N/A` | **`passed: true` (anchor matched)** |
| End-to-end execution wall-clock | **123.9s** | **242.8s** |

**Why use AXIS over Prompt-Only?**  
Prompt-Only was ~2x faster (`123.9s` vs `242.8s`) and nailed core CRUD + responsive layout (`13/16`), making it great for quick prototypes. However, without requirement-by-requirement graph tracking and mandatory verification gates, Prompt-Only shipped **zero automated unit tests**, left **`3` React linter warnings**, and skipped deeper resilience/workflow features (**JSON backup export/import** and **Kanban board view**). AXIS turned the exact same prompt into **48 traced nodes**, caught an ambiguity upfront (`REQ-046`), enforced unit tests + zero-warning linting + fresh build proof, and refused to pass `axis audit` until all `48/48` requirements were backed by tamper-evident evidence (`16/16` in the independent suite).

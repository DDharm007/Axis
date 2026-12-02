# AXIS V2 — Real-World Development Benchmark (ORBIT)

> **Note:** Screenshot assets for this experiment were retired when the V3 three-arm benchmark replaced the published image evidence (see [docs/benchmark/v3/README.md](../v3/README.md)). Text results, JSON logs, and raw evidence below are unchanged.

Date: `2026-12-02`  
Target Application: **ORBIT** (React 19 + TypeScript + Vite SaaS Engineering Operations Platform)  
AXIS Runtime: `axis v0.2.0` (`D:\Personal Projects\Axis\target\release\axis.exe`)  
Shared Input: Single-paragraph natural-language prompt ([shared-original-prompt.txt](shared-original-prompt.txt), SHA-256 `D9363CEE6C0D9E69D1424A90390DF688E7C56FD47C6C777DC5D8699F320A5F1E`)

---

## 1. Executive Summary

Both arms received the **exact same single-paragraph natural-language prompt** with zero extra checklists, follow-up hints, or cross-workspace visibility:
- **Arm A (`benchmark/v2/arm-a-prompt-only`)**: Ordinary prompt-only agent execution (`361685c3-ab40-4634-9d27-9546168db09a`, frozen at `10:04:53+05:30`, `652.0s`).
- **Arm B (`benchmark/v2/arm-b-axis`)**: Executed via the **AXIS V2** workflow (`RUN-409615d72a22`, frozen at `10:19:14+05:30`, `838.4s`).

Evaluated independently using the same blind browser + engineering suite ([evaluate_orbit.mjs](acceptance-tests/evaluate_orbit.mjs)) across 20 checks:
- **Arm A (Prompt-Only)**: **`17 / 20` (`85.0%`)** — passed every core interactive UI workflow (`ORB-01..ORB-17`), built a genuinely polished dark-mode SaaS app in `652.0s`, **but shipped 3 concrete defects**:
  1. `ORB-18`: **`74px` horizontal overflow** on Tablet (`768x1024`).
  2. `ORB-19`: **`1` runtime `404 Not Found` console error**.
  3. `ORB-20`: **Zero automated unit tests (`"test"` absent) and zero linter configured** in `package.json`.
- **Arm B (AXIS V2)**: **`20 / 20` (`100.0%`)** — passed all 20 checks (`0px` overflow at `1440px`, `768px`, and `390px`; `0` console errors; `0` network errors; `8/8` passing Vitest domain tests; `0` `oxlint` warnings/errors), **plus** `47/47` requirements verified through `axis audit` (`passed: true`, cryptographic hash chain & anchor valid) and `10/10` PageContracts verified by `axis verify-browser`.

---

## 2. How AXIS V2 Transformed One Paragraph Into Execution

1. **Prompt Preservation & Decomposition (`axis analyze`)**:
   - Preserved exact prompt bytes and compiled **`47` `REQ-001`..`REQ-047` clauses** (`0` silent drops, `0` ambiguities) in [axis-evidence/analyze.json](axis-evidence/analyze.json).
   - Identified **`7` interconnected domain entities** (`Workspace`, `Project`, `Milestone`, `EngineeringTask`, `TeamMember`, `ActivityEventAndNotification`, `WorkspaceSettings`) and explicit/strongly-implied classifications.
2. **Architecture & Design Intelligence (`axis architecture`)**:
   - Synthesized an explicit `ApplicationArchitecture` (**10 routes**, responsive breakpoints at `1440px`/`768px`/`390px`, centralized pure reducer + `localStorage` validation strategy) and a domain-adapted `DesignContract` (**10 `PageContract`s**, required controls, SVG visualization strategy, and explicitly marked revisable inferred decisions) in [axis-evidence/architecture_and_design.json](axis-evidence/architecture_and_design.json).
3. **Real Runtime Failure Recovery & Snapshot Evolution**:
   - Initial `npm run typecheck` failed with `TS2882` (`src/vite-env.d.ts` missing). Recorded via `axis recover` (`FailureCategory: CompileError` + `RetryDelta` in [axis-evidence/recover.json](axis-evidence/recover.json)).
   - Initial `axis verify -- npm run build` caught tree hash mutation from regenerating `dist/` / `tsconfig.tsbuildinfo`, motivating a verified fix in `crates/axis-verify/src/snapshot.rs` (`4688f9b`).
   - Initial `axis verify-browser` caught route matching nuances in `scripts/browser_probe.mjs`, fixed in `6764f6a`, before passing `10/10` PageContracts (`VERIF-BROWSER` & `VERIF-VISUAL`).
4. **Independent Evidence Ledger & Audit (`axis audit`)**:
   - `axis verify -- npm test` -> `PASS` ([axis-evidence/verify_test.json](axis-evidence/verify_test.json))
   - `axis verify -- npm run lint` -> `PASS` ([axis-evidence/verify_lint.json](axis-evidence/verify_lint.json))
   - `axis verify -- npm run build` -> `PASS` ([axis-evidence/verify_build.json](axis-evidence/verify_build.json))
   - `axis verify-browser` -> `PASS` (`10/10` pages, `3/3` viewports, `0` defects in [axis-evidence/browser_report.json](axis-evidence/browser_report.json))
   - `axis evidence --verify-chain` -> `valid: true, anchor_matched: true` ([axis-evidence/evidence.json](axis-evidence/evidence.json))
   - `axis audit` -> `passed: true` (`47/47` requirements implemented and verified in [axis-evidence/audit.json](axis-evidence/audit.json)).

---

## 3. Side-by-Side Quantitative Results

| Metric | Arm A (`Prompt-Only`) | Arm B (`AXIS V2`) |
|---|---:|---:|
| Verified checks (`evaluate_orbit.mjs`) | **17 / 20 (85.0%)** | **20 / 20 (100.0%)** |
| Pages completed cleanly | **9 / 9 (`Tasks` combined)** | **10 / 10 (`PageContract`s)** |
| Functional workflows (`ORB-01..ORB-17`) | **17 / 17 PASS** | **17 / 17 PASS** |
| Browser responsive checks (`1440 / 768 / 390`) | **FAIL (`74px` overflow at `768px`)** | **PASS (`0px` on all 3)** |
| Console / HTTP asset errors | **1 (`404 Not Found`)** | **0** |
| TypeScript (`tsc --noEmit`) | PASS (`0` errors) | PASS (`0` errors) |
| Production build (`vite build`) | PASS (`397ms`) | PASS (`272ms`) |
| Linter (`oxlint`) | **Not configured** | **PASS (`0` err, `0` warn, 18 files)** |
| Automated unit tests (`vitest`) | **None (`0` tests)** | **PASS (`8 / 8` domain tests)** |
| Critical defects | **1** (`ORB-19` / `ORB-20` missing checks) | **0** |
| Major defects | **1** (`ORB-18` `74px` tablet overflow) | **0** |
| Execution wall-clock | **652.0s** | **838.4s (+186.4s / +28.6%)** |
| Recovery events logged | `N/A` | **1 (`axis recover`)** |
| Requirements unverified by AXIS audit | `N/A` | **0 (`47/47` verified)** |

Raw logs: [Arm A Logs](logs/arm-a/) | [Arm B Logs](logs/arm-b/) | [AXIS Evidence](axis-evidence/) | [Requirements Matrix](requirements.csv) | [Limitations](limitations.md)

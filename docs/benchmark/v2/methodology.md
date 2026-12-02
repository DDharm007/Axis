# AXIS V2 Comparative Benchmark Methodology

## 1. Hypothesis
When given **one single-paragraph high-level SaaS brief** ([shared-original-prompt.txt](shared-original-prompt.txt)), an ordinary coding agent (Arm A) interprets the paragraph in context and moves straight into coding, whereas AXIS V2 (Arm B) internally transforms the exact same paragraph into traceable requirements, data entities, an `ApplicationArchitecture`, a `DesignContract` (`PageContract`s), adaptive execution waves, independent CLI + browser/visual verification (`VERIF-BROWSER` / `VERIF-VISUAL`), and a tamper-evident completion gate (`axis audit`).

We test whether this structured V2 pipeline yields measurable differences in functional completeness, engineering rigor, responsive/visual defect avoidance, and verifiable completion.

## 2. Isolation & Experimental Controls
- **Identical Prompt**: Character-for-character identical paragraph (`D9363CEE6C0D9E69D1424A90390DF688E7C56FD47C6C777DC5D8699F320A5F1E`), no additional feature checklists or follow-up specifications provided to Arm A.
- **Arm A Execution (`benchmark/v2/arm-a-prompt-only/`)**: Executed in an isolated subagent (`361685c3-ab40-4634-9d27-9546168db09a`, `Model: inherit`) forbidden from reading outside its workspace. Frozen immediately upon completion (`10:04:53+05:30`).
- **Arm B Execution (`benchmark/v2/arm-b-axis/`)**: Executed using `target/release/axis.exe` `v0.2.0` (`init`, `analyze`, `run`, `architecture`, `inspect`, `task`, `recover`, `verify`, `verify-browser`, `evidence`, `audit`, `report`) and [SKILL.md](../../../skills/axis/SKILL.md). Frozen immediately upon audit pass (`10:19:14+05:30`).
- **Blind Shared Evaluator (`acceptance-tests/evaluate_orbit.mjs`)**: Serves each frozen `dist/` cleanly via `vite preview` and evaluates both arms using anonymized labels (`candidate-arm-a`, `candidate-arm-b`), capturing 12 screenshots per arm and running 20 identical checks (`ORB-01..ORB-20`).

## 3. Defects Discovered & Fixed in Evaluator Harness During Benchmarking
During evaluation, selector heuristics in `evaluate_orbit.mjs` initially caused false negatives on Arm A (e.g., `/Board/i` matched `"Key**board** Shortcuts"`, non-`.first()` strict mode on project create toast, and `"Filter by..."` input wording differing from `"Search..."`). Those selector bugs in `evaluate_orbit.mjs` were corrected evenly for both arms without modifying either frozen application so all remaining failures reflect genuine product/engineering differences.

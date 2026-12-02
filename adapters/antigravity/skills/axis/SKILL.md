---
name: axis
description: Antigravity native workflow for AXIS graph-guided execution, UI design intelligence, requirement traceability, failure recovery, and fresh verification gates.
---

# AXIS (Antigravity Plugin Skill)

Follow `skills/axis/SKILL.md` for every non-trivial coding task:

1. Initialize or attach an AXIS run (`axis init`, `axis run --prompt-file ...` or `axis inspect .`).
2. Pull the next dependency-ready node (`axis task next`), claim execution (`axis task start`), complete it (`axis task complete`), and record changed paths.
3. For multi-agent sub-tasks, issue bounded contracts with `axis delegate` (checking lock disjointness and read-only parent locks; using isolated `axis worktree create` when parallel edits run).
4. Execute independent validators through `axis verify -- ...` and verify ledger integrity with `axis audit`.
5. For frontend work, follow AXIS UI Design Intelligence: load `design-intelligence.md`, `design-language-selection.md`, the chosen language reference, and `anti-generic-ui.md`; inspect the rendered result with `visual-quality-checklist.md` (aligned to `axis verify-visual`'s 12 dimensions).
6. Note: Antigravity hook enforcement requires `axis` on `PATH` (`cargo install --path crates/axis-cli`).

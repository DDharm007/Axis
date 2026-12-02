---
name: axis
description: AXIS graph-guided coding-agent execution skill for OpenAI Codex CLI with UI design intelligence, requirement traceability, recovery deltas, and verified completion gates.
---

# AXIS for OpenAI Codex CLI

Follow `skills/axis/SKILL.md`:
- Preserve user prompt verbatim (`axis run`), extract requirements (`axis analyze`), and execute ready tasks (`axis task next` / `start` / `complete`).
- Pair `.codex/hooks.json` with `axis hook --host codex ...` for hard `PreToolUse` / `PostToolUse` / `Stop` enforcement (blocking unsafe calls with exit code `2` + stderr feedback).
- For frontend work, follow the UI Design Intelligence section: load `design-language-selection.md`, the chosen language reference, and `anti-generic-ui.md`; run `visual-quality-checklist.md` before completion.
- Never claim completion until `axis verify -- ...` passes against an unmutated tree and `axis audit` exits `0`.

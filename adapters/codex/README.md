# AXIS OpenAI Codex CLI Adapter

Install into a repository or global Codex home:
- Copy `AGENTS.md` to your repository root.
- Stage `hooks.json` at `~/.codex/hooks.json` or `.codex/hooks.json` (ensure `axis` is installed on `PATH`).
- Install the skill into `.agents/skills/axis/` or `~/.codex/skills/axis/`.

`axis hook --host codex pre-tool` parses Codex stdin JSON (`tool_name`, `tool_input`, including `apply_patch` file targets), checks read-before-write/scope/shell safety, and exits with code `2` + `stderr` guidance on policy denial.

For frontend work, the skill applies **AXIS UI Design Intelligence (V0.3.0)**: load the relevant design references on demand and inspect the rendered result before completion.

# AXIS Cursor Adapter

- Copy `axis.mdc` to `.cursor/rules/axis.mdc` (uses `alwaysApply: true` MDC frontmatter).
- Copy `hooks.json` (`version: 1`) to `.cursor/hooks.json` or `~/.cursor/hooks.json` with `axis` on `PATH`.
- `beforeShellExecution` and `preToolUse` configure `failClosed: true`, outputting Cursor-native `{"permission":"allow"|"deny"|"ask", ...}` JSON and exit code `2` on block.
- `afterFileEdit` invalidates stale verification evidence automatically.
- `stop` validates `axis audit` before concluding unless already inside a stop continuation cycle.
- **UI Design Intelligence (V0.3.0):** `axis.mdc` points frontend tasks at the design references (language selection, anti-generic rules, visual-quality checklist) for on-demand loading.

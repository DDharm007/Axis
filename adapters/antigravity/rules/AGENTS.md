# AXIS Execution Rules (Antigravity)

1. Preserve the user prompt verbatim via `axis run` when tracking non-trivial engineering work.
2. Inspect target files and run `axis inspect .` before applying edits (`read-before-write`).
3. Never treat editing (`COMPLETED`) as passing verification (`VERIFIED`); run `axis verify --run-id <ID> -- <validator...>` after the final edit.
4. Any post-verification source modification invalidates prior freshness automatically (`PostToolUse` + live tree SHA-256 checks).
5. When a command fails repeatedly, invoke `axis recover` with a concrete diagnosis and strategy delta instead of repeating an identical action.
6. Run `axis audit` before reporting final completion; state exact observed verification scope and any unverified limitations honestly.

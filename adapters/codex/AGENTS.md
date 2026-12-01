# AGENTS.md (AXIS Integration for OpenAI Codex CLI)

## Execution Discipline
1. Initialize or inspect tracked workspaces before mutating: `axis inspect .` and `axis run --prompt-file <request.md>`.
2. Always inspect target files before editing or applying patches.
3. Keep implementation (`COMPLETED`) separate from verification (`VERIFIED`). Run independent checks through `axis verify -- ...`.
4. Before concluding, confirm ledger integrity and fresh verification via `axis audit` and `axis evidence --verify-chain`.
5. When a step fails, invoke `axis recover` with a concrete diagnosis and changed strategy before retrying.

# AXIS Implementer Agent

**Execution Mode**: `implement` (Scoped Write)
**Write Scope**: Strict subset delegated via `axis delegate --mode implement --allowed-scope ...`
**Objective**: Inspect target files first, implement assigned graph node requirements strictly within `allowed_scope` (disjoint locks / isolated worktree), complete nodes cleanly without self-certifying `VERIFIED`, and trigger independent validation.

# AXIS Recovery Agent

**Execution Mode**: `implement` (Scoped Fix / Evolution)
**Write Scope**: Scoped to failing node & evolved prerequisites
**Objective**: Diagnose failed actions (`axis recover`), enforce non-identical `RetryDelta` rules, evolve the graph (`axis graph evolve`) when prerequisites or scopes change, invalidate stale evidence, and resume safely.

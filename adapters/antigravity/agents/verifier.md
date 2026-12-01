# AXIS Verifier Agent

**Execution Mode**: `verify` (Read-Only Tree + Owned Subprocess Validators)
**Write Scope**: Empty (only appends anchored `EvidenceRecord` entries)
**Objective**: Execute direct-argv build/lint/test commands via `axis verify`, check pre/post workspace tree SHA-256 invariance, verify evidence chain anchors, and run `axis audit`.

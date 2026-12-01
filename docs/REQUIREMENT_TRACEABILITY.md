# AXIS Requirement Extraction & Traceability

## Zero Silent Drops Guarantee

Every prompt submitted via `axis analyze` or `axis run` is persisted verbatim (`raw_text`, exact byte length, UTC timestamp, and SHA-256 digest) in the `prompts` SQLite table.

The parser in `crates/axis-requirements`:
1. Segments headings, bullet items, checkboxes, numbered lists, and multi-clause sentences without breaking file paths, version strings, or code backticks.
2. Assigns each non-empty instruction a stable `REQ-NNN` ID and exact byte/line `SourceSpan`.
3. Separates requirements by category (`Functional`, `NonFunctional`, `ExpectedBehavior`, `Constraint`, `Prohibition`, `AcceptanceCriterion`, `Delivery`) and priority (`Must`, `Should`, `Preference`).
4. Derives an `Implicit` acceptance-criterion requirement if functional edits are requested without any explicit verification criterion.
5. Flags ambiguities (underspecified pronouns such as `"fix it"`, unmeasurable qualifiers such as `"better"` or `"properly"`, open-ended lists like `"etc."`) instead of inventing ungrounded interpretations.
6. Detects contradictions (read-only directive vs. mutating edit, positive directive overlapping a prohibition on the same file/token, mutually incompatible backends like SQLite vs. PostgreSQL) and inserts a `BLOCKED` `HUMAN_APPROVAL` node during compilation.

## Coverage Accounting

`build_coverage_report` guarantees every requirement reports exact membership across:
- `total_requirements`
- `mapped_requirements` (linked to at least one execution node AND one verification node)
- `implemented_requirements` (`COMPLETED` or `VERIFIED`)
- `verified_requirements` (`VERIFIED` execution nodes AND fresh `PASS` validators)
- `unmapped_requirements`
- `blocked_requirements`
- `unverified_requirements`

`axis audit` blocks completion whenever any requirement is unmapped, blocked, conflicted, or unverified.

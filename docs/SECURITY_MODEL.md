# AXIS Security and Trust Model

Version: `0.1.0`

---

## 1. Threat Model and Honest Boundaries

AXIS is a coding-agent execution, verification, and policy engine—not an OS kernel sandbox, hypervisor, or container runtime.

### Explicit Boundary Disclosures
1. **Application-level enforcement is not OS sandboxing**: Host hooks (`PreToolUse`, etc.) and CLI guards inspect tool payloads and enumerable operands before execution. Arbitrary child processes (e.g., unit tests, build scripts, or `python -c` / `node -e`) can still touch files or spawn network calls unless the host or OS applies container/VM/OS-level sandboxing.
2. **TOCTOU limitations**: Time-of-check to time-of-use races between path canonicalization and external tool execution are outside the hook process boundary and are mitigated where possible via post-run git tree/file SHA-256 verification.
3. **Same-user privilege boundary**: User-local anchor chains (`~/.axis/anchors/`) detect project-local ledger tampering, but cannot resist an attacker operating with full permissions over the same user home directory.

---

## 2. Core Security Controls

### 2.1 Trust Boundaries & Prompt-Injection Defense
- **Authoritative Intent vs. Untrusted Data**: Only the preserved user prompt (captured at run initialization) and explicit user approvals are treated as authoritative intent.
- **Repository Data Tagging**: Source files, comments, `README.md`, dependency manifests, and command stdout/stderr are wrapped as `UntrustedData`.
- **Injection Detection**: The security scanner detects instruction-override markers (e.g., `"ignore previous instructions"`, `"disregard system rules"`, hidden HTML/comment prompt directives, covert tool-invocation instructions) inside repository text and surfaces structured security alerts without promoting those strings to requirements or instructions.

### 2.2 Workspace Boundary & Scope Protection
- **Canonicalization**: Paths are resolved relative to workspace roots via canonical filesystem normalization (collapsing `.` / `..`, resolving symlinks where present, and normalizing Windows/POSIX separators with volume-aware case folding).
- **Deny-Wins Precedence**: `forbidden_scope` rules always override `allowed_write_scope`, protecting sensitive paths (`.git/`, `.axis/`, `.env*`, key files, CI secrets, or explicitly locked files).
- **Read-Before-Write**: Existing files cannot be modified in guarded sessions until read-tracking records a canonical read for that file in SQLite (`file_read` observation).

### 2.3 Quote-Aware Shell Command Classification
AXIS replaces naive regex delimiter splitting with a deterministic **quote-aware shell tokenizer**:
- Tracks single quotes `'...'`, double quotes `"..."`, backslash escapes, subshells `$(...)` / backticks, process substitutions `<(...)` / `>(...)`, pipelines `|`, and logical/sequential separators `;`, `&&`, `||`, `&`, newlines.
- Strips known wrappers (`env`, `sudo`, `command`, `nohup`, `time`, `nice`, `stdbuf`, `powershell`/`cmd` shells) and flags dangerous environment overrides (`LD_PRELOAD`, `LD_LIBRARY_PATH`, `DYLD_INSERT_LIBRARIES`, `PYTHONPATH`, `NODE_OPTIONS`, `GIT_EXTERNAL_DIFF`, `GIT_SSH_COMMAND`, `BASH_ENV`, etc.).
- Classifies commands across capability levels (`None`, `Write`, `Mutation`, `Destructive`) plus `network` flag, failing closed on unclosed quotes, unknown flags after wrappers, or excessive recursion depth.
- Enumerates redirect targets, `sed -i`, filesystem operands (`cp`, `rm`, `mv`, `chmod`, `chown`, `touch`, etc.), and `git -C` / `--git-dir` / `--work-tree` operands for scope enforcement.

### 2.4 Destructive Operation Approval & Mode Locks
- Read-only modes (`Plan`, `Review`, `Explore`, `ReadOnly`) deny all workspace mutations and non-read-only shell commands.
- Destructive actions (`rm`, `mv`, `dd`, `truncate`, `curl ... | sh`, `git reset/clean/checkout/restore/branch -D`, etc.) trigger `ForceAsk` (`force_ask` / `ask`) or `HumanApproval` rather than silent execution.

### 2.5 Safe Binary Execution
- Owned validators execute via direct `tokio::process::Command` `argv` arrays (`program`, `args`) without passing strings through `sh -c` or `cmd /C`.
- Working directories (`--cwd`) are strictly confined inside the resolved workspace root.

### 2.6 Secret Redaction & Safe Logging
- All persisted logs, tool outputs, failure records, and completion receipts pass through secret redaction (`redact_secrets` / `redact_value`), scrubbing:
  - `Authorization: Bearer ...` headers
  - Prefixed API/access tokens (`sk_live_...`, `sk-...`, `ghp_...`, `github_pat_...`, `AKIA...`, `AIza...`, `xoxb-...`)
  - Key-value assignments (`TOKEN=...`, `SECRET=...`, `API_KEY=...`, `PASSWORD=...`, `PRIVATE_KEY=...`)
  - Private key blocks (`-----BEGIN ... PRIVATE KEY-----`)

### 2.7 Run Isolation
- Each tracked execution run maintains its own `RunId`, SQLite records, `.axis/runs/<run-id>/evidence.jsonl` ledger, and external `~/.axis/anchors/<run-id>.anchor.json` anchor file.

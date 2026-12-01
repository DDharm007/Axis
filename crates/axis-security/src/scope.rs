use crate::shell::{classify_shell, MutationLevel};
use axis_core::ExecutionMode;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::path::{Component, Path, PathBuf};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ActionKind {
    Read,
    Write,
    Execute,
    Network,
    Delegate,
    Other,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NormalizedAction {
    pub kind: ActionKind,
    pub tool: String,
    pub paths: Vec<String>,
    pub raw_command: String,
    pub mutation: MutationLevel,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PolicyDecision {
    Allow,
    Deny { reason: String },
    ForceAsk { reason: String },
}

pub struct PolicyInput<'a> {
    pub mode: ExecutionMode,
    pub workspace_root: &'a Path,
    pub allowed_scope: &'a [String],
    pub forbidden_scope: &'a [String],
    pub read_paths: &'a BTreeSet<String>,
    pub failed_fingerprints: &'a BTreeSet<String>,
    pub action_fingerprint: &'a str,
}

/// Normalize a host tool call (or CLI guard envelope) into a host-agnostic `NormalizedAction`.
pub fn normalize_tool_action(tool: &str, args: &serde_json::Value) -> NormalizedAction {
    let lower = tool.trim().to_ascii_lowercase();
    match lower.as_str() {
        "view_file" | "read_file" | "read" | "view" | "list_dir" | "grep_search" | "grep"
        | "glob" | "ls" | "find_by_name" => {
            let path = extract_path_arg(args);
            NormalizedAction {
                kind: ActionKind::Read,
                tool: lower,
                paths: path.into_iter().collect(),
                raw_command: String::new(),
                mutation: MutationLevel::None,
            }
        }
        "write_to_file"
        | "write_file"
        | "create_file"
        | "edit_file"
        | "replace_file_content"
        | "multi_replace_file_content"
        | "edit"
        | "multi_edit"
        | "multiedit"
        | "notebook_edit"
        | "str_replace_editor"
        | "write"
        | "patch"
        | "apply_patch" => {
            let mut paths: Vec<String> = extract_path_arg(args).into_iter().collect();
            if paths.is_empty() {
                paths = extract_patch_paths(args);
            }
            NormalizedAction {
                kind: ActionKind::Write,
                tool: lower,
                paths,
                raw_command: String::new(),
                mutation: MutationLevel::Write,
            }
        }
        "run_command" | "bash" => {
            let cmd = args
                .get("CommandLine")
                .or_else(|| args.get("command"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            let cls = classify_shell(&cmd);
            NormalizedAction {
                kind: if cls.network {
                    ActionKind::Network
                } else {
                    ActionKind::Execute
                },
                tool: lower,
                paths: cls.paths,
                raw_command: cmd,
                mutation: cls.mutation,
            }
        }
        "invoke_subagent" => NormalizedAction {
            kind: ActionKind::Delegate,
            tool: lower,
            paths: Vec::new(),
            raw_command: String::new(),
            mutation: MutationLevel::None,
        },
        _ => NormalizedAction {
            kind: ActionKind::Other,
            tool: lower,
            paths: Vec::new(),
            raw_command: String::new(),
            mutation: MutationLevel::None,
        },
    }
}

fn extract_path_arg(args: &serde_json::Value) -> Option<String> {
    for key in [
        "TargetFile",
        "target_file",
        "file_path",
        "Path",
        "path",
        "filename",
        "AbsolutePath",
        "absolute_path",
        "filePath",
        "DirectoryPath",
        "SearchPath",
        "SearchDirectory",
    ] {
        if let Some(s) = args.get(key).and_then(|v| v.as_str()) {
            if !s.trim().is_empty() {
                return Some(s.to_string());
            }
        }
    }
    None
}

fn extract_patch_paths(args: &serde_json::Value) -> Vec<String> {
    let raw = args
        .get("patch")
        .or_else(|| args.get("input"))
        .or_else(|| args.get("content"))
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let mut out = Vec::new();
    for line in raw.lines() {
        for prefix in [
            "*** Update File: ",
            "*** Add File: ",
            "*** Delete File: ",
            "+++ b/",
        ] {
            if let Some(rest) = line.strip_prefix(prefix) {
                let path = rest.trim();
                if !path.is_empty() && path != "/dev/null" && !out.contains(&path.to_string()) {
                    out.push(path.to_string());
                }
            }
        }
    }
    out
}

/// Produce a case-folded (Windows/macOS) slash-normalized canonical key matching `evaluate_action`'s
/// internal `read_paths` check.
pub fn canonical_path_key(raw: &str, workspace_root: &Path) -> String {
    let canon = canonicalize_path(raw, workspace_root);
    path_cmp_key(&canon)
}

/// Canonicalize a path relative to `workspace_root`, collapsing `.` and `..` lexically and resolving
/// symlinks when the path exists on disk. Strips Windows `\\?\` prefix for deterministic comparisons.
pub fn canonicalize_path(raw: &str, workspace_root: &Path) -> PathBuf {
    let normalized = if cfg!(windows) {
        raw.replace('\\', "/")
    } else {
        raw.to_string()
    };
    let candidate = Path::new(&normalized);
    let joined = if candidate.is_absolute() {
        candidate.to_path_buf()
    } else {
        workspace_root.join(candidate)
    };
    let resolved = std::fs::canonicalize(&joined).unwrap_or_else(|_| lexical_normalize(&joined));
    strip_win_prefix(resolved)
}

fn lexical_normalize(path: &Path) -> PathBuf {
    let mut stack = Vec::new();
    for comp in path.components() {
        match comp {
            Component::CurDir => {}
            Component::ParentDir => {
                if !matches!(
                    stack.last(),
                    None | Some(Component::RootDir) | Some(Component::Prefix(_))
                ) {
                    stack.pop();
                }
            }
            other => stack.push(other),
        }
    }
    stack.iter().collect()
}

fn strip_win_prefix(path: PathBuf) -> PathBuf {
    #[cfg(windows)]
    {
        let s = path.to_string_lossy();
        if let Some(stripped) = s.strip_prefix(r"\\?\") {
            return PathBuf::from(stripped);
        }
    }
    path
}

fn path_cmp_key(path: &Path) -> String {
    let s = path.to_string_lossy().replace('\\', "/");
    if cfg!(windows) || cfg!(target_os = "macos") {
        s.to_ascii_lowercase()
    } else {
        s
    }
}

/// Return true if `target` resolves within any entry in `scopes` (never allowing `..` or symlink escape).
pub fn target_in_scope(target: &str, scopes: &[String], workspace_root: &Path) -> bool {
    let target_canon = canonicalize_path(target, workspace_root);
    let target_key = path_cmp_key(&target_canon);
    let target_path = Path::new(&target_key);

    for scope in scopes {
        if scope.trim().is_empty() {
            continue;
        }
        let scope_canon = canonicalize_path(scope, workspace_root);
        let scope_key = path_cmp_key(&scope_canon);
        let scope_path = Path::new(&scope_key);
        if target_path.starts_with(scope_path) {
            return true;
        }
    }
    false
}

/// Detect inherently sensitive file names/paths (`.env`, private keys, credentials).
pub fn is_sensitive_path(target: &str) -> bool {
    let lower = target.replace('\\', "/").to_ascii_lowercase();
    let name = lower.rsplit('/').next().unwrap_or("");
    if matches!(
        name,
        ".env" | ".envrc" | "credentials.json" | ".npmrc" | ".pypirc" | "id_rsa" | "id_ed25519"
    ) || name.starts_with(".env.")
        || name.ends_with(".pem")
        || name.ends_with(".key")
        || name.ends_with(".p12")
        || name.ends_with(".pfx")
    {
        return true;
    }
    name.split(|c: char| !c.is_alphanumeric() && c != '_')
        .any(|seg| {
            matches!(
                seg,
                "secret" | "secrets" | "credential" | "credentials" | "password"
            )
        })
}

/// Deterministically evaluate an action against mode lock, forbidden scope, allowed scope,
/// destructive confirmation, read-before-write, and duplicate-failure prevention.
pub fn evaluate_action(action: &NormalizedAction, input: &PolicyInput<'_>) -> PolicyDecision {
    // 1. Read-only mode lock.
    if (action.kind == ActionKind::Write || action.mutation != MutationLevel::None)
        && input.mode.is_read_only()
    {
        return PolicyDecision::Deny {
            reason: format!(
                "Action lock: mode {:?} is read-only and denies {}",
                input.mode, action.tool
            ),
        };
    }

    // 2. Workspace boundary + forbidden scope (deny-wins precedence).
    if matches!(
        action.kind,
        ActionKind::Write | ActionKind::Execute | ActionKind::Network
    ) {
        let root_canon = canonicalize_path(".", input.workspace_root);
        for p in &action.paths {
            let p_canon = canonicalize_path(p, input.workspace_root);
            if !p_canon.starts_with(&root_canon) {
                return PolicyDecision::Deny {
                    reason: format!(
                        "Workspace boundary escape blocked: '{p}' resolves outside workspace"
                    ),
                };
            }
            if target_in_scope(p, input.forbidden_scope, input.workspace_root) {
                return PolicyDecision::Deny {
                    reason: format!("Forbidden scope violation: '{p}' matches forbidden_scope"),
                };
            }
        }
    }

    // 3. Allowed write scope guard.
    if !input.allowed_scope.is_empty() && action.kind == ActionKind::Write {
        for target in &action.paths {
            if !target_in_scope(target, input.allowed_scope, input.workspace_root) {
                return PolicyDecision::Deny {
                    reason: format!("Scope violation: '{target}' is outside allowed_write_scope"),
                };
            }
        }
    }

    if !input.allowed_scope.is_empty()
        && matches!(action.kind, ActionKind::Execute | ActionKind::Network)
        && action.mutation != MutationLevel::None
        && !action.paths.is_empty()
    {
        for p in &action.paths {
            if !target_in_scope(p, input.allowed_scope, input.workspace_root) {
                return PolicyDecision::Deny {
                    reason: format!(
                        "Scope violation: shell operand '{p}' is outside allowed_write_scope"
                    ),
                };
            }
        }
    }

    // 4. Destructive confirmation gate.
    if action.mutation == MutationLevel::Destructive {
        return PolicyDecision::ForceAsk {
            reason: "Destructive command requires explicit operator approval".into(),
        };
    }

    // 5. Read-before-write enforcement on existing files.
    if action.kind == ActionKind::Write {
        for target in &action.paths {
            let canon = canonicalize_path(target, input.workspace_root);
            let key = path_cmp_key(&canon);
            if canon.exists() && !input.read_paths.contains(&key) {
                return PolicyDecision::Deny {
                    reason: format!(
                        "Read-before-write violation: inspect '{target}' before mutating it"
                    ),
                };
            }
        }
    }

    // 6. Duplicate failed action prevention.
    if !input.action_fingerprint.is_empty()
        && input.failed_fingerprints.contains(input.action_fingerprint)
    {
        return PolicyDecision::Deny {
            reason: "Duplicate failed action blocked: supply a changed diagnosis/strategy via `axis recover` first".into(),
        };
    }

    PolicyDecision::Allow
}

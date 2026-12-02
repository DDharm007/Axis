use axis_core::{sha256_bytes, sha256_canonical, Result};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::Path;
use std::process::Command;
use walkdir::WalkDir;

const SKIP_DIRS: &[&str] = &[
    ".git",
    ".axis",
    "target",
    "node_modules",
    "dist",
    ".vite",
    "__pycache__",
    ".venv",
    "venv",
];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct WorkspaceSnapshot {
    pub is_git: bool,
    pub git_head: Option<String>,
    pub tree_sha256: String,
    pub file_hashes: BTreeMap<String, String>,
}

/// Capture a deterministic SHA-256 snapshot of all non-ignored workspace source files
/// for BOTH Git repositories and non-Git directories.
pub fn capture_workspace_snapshot(root: &Path) -> Result<WorkspaceSnapshot> {
    let git_head = probe_git_head(root);
    let is_git = root.join(".git").exists() || git_head.is_some();

    let mut file_hashes = BTreeMap::new();
    for entry in WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            let name = e.file_name().to_string_lossy();
            !SKIP_DIRS.contains(&name.as_ref())
        })
    {
        let Ok(entry) = entry else { continue };
        if !entry.file_type().is_file() {
            continue;
        }
        let Ok(rel) = entry.path().strip_prefix(root) else {
            continue;
        };
        let rel_str = rel.to_string_lossy().replace('\\', "/");
        if rel_str.ends_with(".tsbuildinfo") {
            continue;
        }
        if let Ok(bytes) = std::fs::read(entry.path()) {
            file_hashes.insert(rel_str, sha256_bytes(&bytes));
        }
    }

    let tree_sha256 = sha256_canonical(&(&git_head, &file_hashes))?;
    Ok(WorkspaceSnapshot {
        is_git,
        git_head,
        tree_sha256,
        file_hashes,
    })
}

fn probe_git_head(root: &Path) -> Option<String> {
    let out = Command::new("git")
        .args(["rev-parse", "--verify", "HEAD"])
        .current_dir(root)
        .output()
        .ok()?;
    if out.status.success() {
        let head = String::from_utf8_lossy(&out.stdout).trim().to_string();
        if !head.is_empty() {
            return Some(head);
        }
    }
    None
}

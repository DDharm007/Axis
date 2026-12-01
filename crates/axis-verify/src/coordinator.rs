use axis_core::{AgentId, AxisError, ExecutionMode, NodeId, ReqId, Result, RunId};
use axis_runtime::AxisStore;
use axis_security::{canonicalize_path, target_in_scope};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::Row;
use std::path::{Path, PathBuf};
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DelegatedWorkItem {
    pub agent_id: AgentId,
    pub parent_run_id: RunId,
    pub node_id: NodeId,
    pub mode: ExecutionMode,
    pub allowed_scope: Vec<String>,
    pub forbidden_scope: Vec<String>,
    pub req_ids: Vec<ReqId>,
    pub worktree_path: Option<String>,
    pub advisory_only: bool,
    pub host_parallel_supported: bool,
    pub execution_mode_label: String,
    pub token_budget: u64,
}

/// Check if two path scopes overlap conservatively.
pub fn check_scope_overlap(left: &[String], right: &[String], workspace_root: &Path) -> bool {
    if left.is_empty() || right.is_empty() {
        return true;
    }
    for a in left {
        for b in right {
            if target_in_scope(a, std::slice::from_ref(b), workspace_root)
                || target_in_scope(b, std::slice::from_ref(a), workspace_root)
            {
                return true;
            }
        }
    }
    false
}

/// Derive a strictly bounded child delegation contract enforcing:
/// 1. No read-only -> mutating mode escalation
/// 2. Strict child scope containment inside parent scope & outside parent forbidden_scope
/// 3. Criterion/requirement subset ownership
/// 4. Honest sequential fallback disclosure when host does not support parallel subagents.
#[allow(clippy::too_many_arguments)]
pub fn delegate_contract(
    parent_run_id: &RunId,
    node_id: &NodeId,
    parent_mode: ExecutionMode,
    child_mode: ExecutionMode,
    parent_allowed: &[String],
    parent_forbidden: &[String],
    child_scope: &[String],
    parent_reqs: &[ReqId],
    child_reqs: &[ReqId],
    workspace_root: &Path,
    host_parallel_supported: bool,
    token_budget: u64,
) -> Result<DelegatedWorkItem> {
    if parent_mode.is_read_only() && !child_mode.is_read_only() {
        return Err(AxisError::SecurityViolation(format!(
            "mode escalation denied: read-only parent {:?} cannot delegate mutating child {:?}",
            parent_mode, child_mode
        )));
    }

    let advisory_only = child_mode.is_read_only();
    if advisory_only && !child_scope.is_empty() {
        return Err(AxisError::SecurityViolation(
            "advisory read-only child must have an empty allowed write scope".into(),
        ));
    }
    if !advisory_only && child_scope.is_empty() {
        return Err(AxisError::SecurityViolation(
            "mutating child delegation requires explicit non-empty allowed write scope".into(),
        ));
    }

    for entry in child_scope {
        if !parent_allowed.is_empty() && !target_in_scope(entry, parent_allowed, workspace_root) {
            return Err(AxisError::ScopeViolation {
                path: entry.clone(),
            });
        }
        if target_in_scope(entry, parent_forbidden, workspace_root) {
            return Err(AxisError::ForbiddenScopeViolation {
                path: entry.clone(),
                rule: format!("{parent_forbidden:?}"),
            });
        }
    }

    for req in child_reqs {
        if !parent_reqs.contains(req) {
            return Err(AxisError::RequirementCoverage(format!(
                "delegated requirement {} does not exist in parent run {}",
                req, parent_run_id
            )));
        }
    }

    Ok(DelegatedWorkItem {
        agent_id: AgentId::generate(),
        parent_run_id: parent_run_id.clone(),
        node_id: node_id.clone(),
        mode: child_mode,
        allowed_scope: child_scope.to_vec(),
        forbidden_scope: parent_forbidden.to_vec(),
        req_ids: child_reqs.to_vec(),
        worktree_path: None,
        advisory_only,
        host_parallel_supported,
        execution_mode_label: if host_parallel_supported && !advisory_only {
            "parallel-worktree-eligible".into()
        } else {
            "sequential-fallback".into()
        },
        token_budget,
    })
}

/// Acquire an exclusive path ownership lock for an agent in SQLite (`agent_locks`),
/// rejecting concurrent conflicting writers on overlapping paths.
pub async fn acquire_file_lock(
    store: &AxisStore,
    run_id: &RunId,
    agent_id: &AgentId,
    path: &str,
    workspace_root: &Path,
) -> Result<()> {
    let canon = canonicalize_path(path, workspace_root)
        .to_string_lossy()
        .replace('\\', "/");

    let rows = sqlx::query("SELECT path, agent_id FROM agent_locks WHERE run_id = ?")
        .bind(run_id.as_str())
        .fetch_all(store.pool())
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

    for row in rows {
        let locked_path: String = row.get("path");
        let holder: String = row.get("agent_id");
        if holder != agent_id.as_str()
            && (locked_path == canon
                || locked_path.starts_with(&format!("{canon}/"))
                || canon.starts_with(&format!("{locked_path}/")))
        {
            return Err(AxisError::SecurityViolation(format!(
                "file ownership conflict: '{}' is already locked by agent {}",
                path, holder
            )));
        }
    }

    sqlx::query(
        "INSERT OR REPLACE INTO agent_locks (run_id, path, agent_id, acquired_at) VALUES (?, ?, ?, ?)",
    )
    .bind(run_id.as_str())
    .bind(canon)
    .bind(agent_id.as_str())
    .bind(Utc::now().to_rfc3339())
    .execute(store.pool())
    .await
    .map_err(|e| AxisError::Persistence(e.to_string()))?;

    Ok(())
}

pub async fn release_run_locks(store: &AxisStore, run_id: &RunId) -> Result<()> {
    sqlx::query("DELETE FROM agent_locks WHERE run_id = ?")
        .bind(run_id.as_str())
        .execute(store.pool())
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;
    Ok(())
}

/// Create an isolated Git worktree for parallel subagent execution or clean benchmark trials.
pub fn create_worktree(
    repo_root: &Path,
    worktree_dir: &Path,
    branch_or_commit: &str,
) -> Result<PathBuf> {
    if let Some(parent) = worktree_dir.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let out = Command::new("git")
        .args([
            "worktree",
            "add",
            "--detach",
            &worktree_dir.to_string_lossy(),
            branch_or_commit,
        ])
        .current_dir(repo_root)
        .output()?;
    if !out.status.success() {
        return Err(AxisError::Persistence(format!(
            "git worktree add failed: {}",
            String::from_utf8_lossy(&out.stderr)
        )));
    }
    Ok(worktree_dir.to_path_buf())
}

/// Remove a detached isolated Git worktree cleanly.
pub fn remove_worktree(repo_root: &Path, worktree_dir: &Path) -> Result<()> {
    let out = Command::new("git")
        .args([
            "worktree",
            "remove",
            "--force",
            &worktree_dir.to_string_lossy(),
        ])
        .current_dir(repo_root)
        .output()?;
    if !out.status.success() && worktree_dir.exists() {
        std::fs::remove_dir_all(worktree_dir)?;
    }
    Ok(())
}

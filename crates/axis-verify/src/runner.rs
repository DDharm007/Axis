use crate::ledger::append_anchored_evidence;
use crate::snapshot::capture_workspace_snapshot;
use axis_core::{
    AxisConfig, AxisError, EvidenceFreshness, EvidenceId, EvidenceRecord, EvidenceVerdict, NodeId,
    ReqId, Result, RunId, VerifId,
};
use axis_runtime::AxisStore;
use axis_security::{canonicalize_path, redact_secrets};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::process::Stdio;
use std::time::{Duration, Instant};
use tokio::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ValidatorRunRequest {
    pub run_id: RunId,
    pub node_id: Option<NodeId>,
    pub req_ids: Vec<ReqId>,
    pub verif_id: VerifId,
    pub validator_id: String,
    pub command_argv: Vec<String>,
    pub cwd_rel: String,
    pub timeout_secs: u64,
}

/// Execute an owned validator via direct argv invocation (never shell interpolation),
/// enforce timeouts & output caps, redact secrets, verify pre/post workspace tree snapshots,
/// and append a hash-linked + externally anchored `EvidenceRecord`.
pub async fn execute_validator(
    config: &AxisConfig,
    store: &AxisStore,
    req: &ValidatorRunRequest,
) -> Result<EvidenceRecord> {
    if req.command_argv.is_empty() {
        return Err(AxisError::VerificationGateFailed {
            node_id: req
                .node_id
                .as_ref()
                .map(|n| n.to_string())
                .unwrap_or_else(|| "unknown".into()),
            reason: "validator command_argv cannot be empty".into(),
        });
    }

    let root_canon = canonicalize_path(".", &config.workspace_root);
    let cwd = canonicalize_path(&req.cwd_rel, &config.workspace_root);
    if !cwd.starts_with(&root_canon) || !cwd.is_dir() {
        return Err(AxisError::SecurityViolation(format!(
            "validator cwd '{}' escapes workspace or is not a directory",
            req.cwd_rel
        )));
    }

    let run = store.get_run(&req.run_id).await?;
    let before = capture_workspace_snapshot(&root_canon)?;
    let start = Instant::now();

    let mut cmd = Command::new(&req.command_argv[0]);
    cmd.args(&req.command_argv[1..])
        .current_dir(&cwd)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    let spawn_result = match cmd.spawn() {
        Ok(c) => Ok(c),
        Err(err) if cfg!(windows) && err.kind() == std::io::ErrorKind::NotFound => {
            let prog = &req.command_argv[0];
            if !prog.contains('.') && !prog.contains('\\') && !prog.contains('/') {
                let mut cmd_win = Command::new(format!("{prog}.cmd"));
                cmd_win
                    .args(&req.command_argv[1..])
                    .current_dir(&cwd)
                    .stdout(Stdio::piped())
                    .stderr(Stdio::piped())
                    .kill_on_drop(true);
                cmd_win.spawn()
            } else {
                Err(err)
            }
        }
        Err(err) => Err(err),
    };

    let child = match spawn_result {
        Ok(c) => c,
        Err(err) => {
            let rec = EvidenceRecord {
                id: EvidenceId::generate(),
                run_id: req.run_id.clone(),
                graph_version: run.current_graph_version,
                node_id: req.node_id.clone(),
                req_ids: req.req_ids.clone(),
                verif_id: req.verif_id.clone(),
                validator_id: req.validator_id.clone(),
                command_argv: req.command_argv.clone(),
                verdict: EvidenceVerdict::Unavailable,
                exit_code: None,
                timed_out: false,
                duration_ms: start.elapsed().as_millis() as u64,
                tree_snapshot_sha256: Some(before.tree_sha256),
                file_hashes: before.file_hashes,
                output_excerpt: String::new(),
                failure_detail: Some(redact_secrets(&format!("validator unavailable: {err}"))),
                recorded_at: Utc::now(),
                freshness: EvidenceFreshness::Invalidated,
                prev_hash: None,
                record_hash: String::new(),
            };
            return append_anchored_evidence(config, store, rec).await;
        }
    };

    let timeout = Duration::from_secs(req.timeout_secs.max(1));
    let output_res = tokio::time::timeout(timeout, child.wait_with_output()).await;
    let elapsed_ms = start.elapsed().as_millis() as u64;
    let after = capture_workspace_snapshot(&root_canon)?;
    let tree_mutated_during_run = before.tree_sha256 != after.tree_sha256;

    let (mut verdict, exit_code, timed_out, raw_excerpt, mut failure_detail) = match output_res {
        Ok(Ok(out)) => {
            let code = out.status.code();
            let combined = format!(
                "{}\n{}",
                String::from_utf8_lossy(&out.stdout),
                String::from_utf8_lossy(&out.stderr)
            );
            let bounded: String = combined
                .chars()
                .take(config.max_output_capture_bytes.min(8192))
                .collect();
            let redacted = redact_secrets(&bounded);
            if out.status.success() {
                (EvidenceVerdict::Pass, code, false, redacted, None)
            } else {
                (
                    EvidenceVerdict::Fail,
                    code,
                    false,
                    redacted.clone(),
                    Some(format!("validator exited with {:?}", code)),
                )
            }
        }
        Ok(Err(err)) => (
            EvidenceVerdict::Interrupted,
            None,
            false,
            String::new(),
            Some(redact_secrets(&format!("validator execution error: {err}"))),
        ),
        Err(_) => (
            EvidenceVerdict::TimedOut,
            None,
            true,
            String::new(),
            Some(format!(
                "validator timed out after {}s",
                req.timeout_secs.max(1)
            )),
        ),
    };

    if tree_mutated_during_run && verdict == EvidenceVerdict::Pass {
        verdict = EvidenceVerdict::Stale;
        failure_detail = Some(
            "workspace files changed during validator execution; evidence marked stale".into(),
        );
    }

    let freshness = if verdict == EvidenceVerdict::Pass && !tree_mutated_during_run {
        EvidenceFreshness::Fresh
    } else {
        EvidenceFreshness::Stale
    };

    let rec = EvidenceRecord {
        id: EvidenceId::generate(),
        run_id: req.run_id.clone(),
        graph_version: run.current_graph_version,
        node_id: req.node_id.clone(),
        req_ids: req.req_ids.clone(),
        verif_id: req.verif_id.clone(),
        validator_id: req.validator_id.clone(),
        command_argv: req.command_argv.clone(),
        verdict,
        exit_code,
        timed_out,
        duration_ms: elapsed_ms,
        tree_snapshot_sha256: Some(after.tree_sha256),
        file_hashes: after.file_hashes,
        output_excerpt: raw_excerpt,
        failure_detail,
        recorded_at: Utc::now(),
        freshness,
        prev_hash: None,
        record_hash: String::new(),
    };

    append_anchored_evidence(config, store, rec).await
}

use crate::ledger::append_anchored_evidence;
use crate::snapshot::capture_workspace_snapshot;
use axis_core::{
    AxisConfig, AxisError, BrowserVerificationReport, DefectSeverity, EvidenceFreshness,
    EvidenceId, EvidenceRecord, EvidenceVerdict, ReqId, Result, RunId, VerifId, VerificationDefect,
};
use axis_runtime::AxisStore;
use axis_security::{canonicalize_path, redact_secrets};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Stdio;
use std::time::{Duration, Instant};
use tokio::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserVerifyRequest {
    pub run_id: RunId,
    pub url: String,
    pub runner_script: PathBuf,
    pub node_program: String,
    pub screenshots_dir: PathBuf,
    pub report_out: PathBuf,
    pub timeout_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserVerifyOutcome {
    pub report: BrowserVerificationReport,
    pub functional_evidence: EvidenceRecord,
    pub visual_evidence: EvidenceRecord,
}

#[derive(Debug, Serialize)]
struct BrowserContractInput<'a> {
    url: &'a str,
    screenshots_dir: String,
    report_out: String,
    visual_metrics_out: String,
    pages: Vec<axis_core::PageContract>,
    routes: Vec<axis_core::RouteSpec>,
    breakpoints: Vec<axis_core::BreakpointSpec>,
}

/// Run an independent headless-browser functional & visual verification pass
/// against the run's synthesized `DesignContract` and `ApplicationArchitecture`,
/// recording cryptographic hash-linked evidence for `VERIF-BROWSER` and `VERIF-VISUAL`.
pub async fn verify_browser_application(
    config: &AxisConfig,
    store: &AxisStore,
    req: &BrowserVerifyRequest,
) -> Result<BrowserVerifyOutcome> {
    let root_canon = canonicalize_path(".", &config.workspace_root);
    let mut graph = store.get_graph_snapshot(&req.run_id, None).await?;
    let run = store.get_run(&req.run_id).await?;
    let before = capture_workspace_snapshot(&root_canon)?;
    let start = Instant::now();

    std::fs::create_dir_all(&req.screenshots_dir)?;
    if let Some(parent) = req.report_out.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let run_dir = config.run_dir(req.run_id.as_str());
    std::fs::create_dir_all(&run_dir)?;
    let contract_path = run_dir.join("browser_contract.json");

    let contract = BrowserContractInput {
        url: &req.url,
        screenshots_dir: req.screenshots_dir.to_string_lossy().into_owned(),
        report_out: req.report_out.to_string_lossy().into_owned(),
        visual_metrics_out: req
            .report_out
            .with_extension("visual.json")
            .to_string_lossy()
            .into_owned(),
        pages: graph
            .design_contract
            .as_ref()
            .map(|d| d.pages.clone())
            .unwrap_or_default(),
        routes: graph
            .architecture
            .as_ref()
            .map(|a| a.routes.clone())
            .unwrap_or_default(),
        breakpoints: graph
            .architecture
            .as_ref()
            .map(|a| a.breakpoints.clone())
            .unwrap_or_default(),
    };
    std::fs::write(&contract_path, serde_json::to_string_pretty(&contract)?)?;

    let mut command_argv = vec![
        req.node_program.clone(),
        req.runner_script.to_string_lossy().into_owned(),
        contract_path.to_string_lossy().into_owned(),
        req.report_out.to_string_lossy().into_owned(),
    ];

    if !req.runner_script.exists() {
        return record_unavailable(
            config,
            store,
            &req.run_id,
            run.current_graph_version,
            &req.url,
            &command_argv,
            &before,
            start.elapsed().as_millis() as u64,
            format!(
                "browser runner script not found at {}",
                req.runner_script.display()
            ),
        )
        .await;
    }

    let mut cmd = Command::new(&req.node_program);
    cmd.args(&command_argv[1..])
        .current_dir(&root_canon)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    let child = match cmd.spawn() {
        Ok(c) => c,
        Err(err) => {
            return record_unavailable(
                config,
                store,
                &req.run_id,
                run.current_graph_version,
                &req.url,
                &command_argv,
                &before,
                start.elapsed().as_millis() as u64,
                format!("browser runtime unavailable: {err}"),
            )
            .await;
        }
    };

    let timeout = Duration::from_secs(req.timeout_secs.max(10));
    let out_res = tokio::time::timeout(timeout, child.wait_with_output()).await;
    let elapsed_ms = start.elapsed().as_millis() as u64;
    let after = capture_workspace_snapshot(&root_canon)?;
    let tree_mutated = before.tree_sha256 != after.tree_sha256;

    let (process_ok, excerpt, err_detail) = match out_res {
        Ok(Ok(out)) => {
            let combined = format!(
                "{}\n{}",
                String::from_utf8_lossy(&out.stdout),
                String::from_utf8_lossy(&out.stderr)
            );
            let bounded: String = combined.chars().take(8192).collect();
            let redacted = redact_secrets(&bounded);
            (
                out.status.success(),
                redacted,
                if out.status.success() {
                    None
                } else {
                    Some(format!(
                        "browser verifier exited with {:?}",
                        out.status.code()
                    ))
                },
            )
        }
        Ok(Err(e)) => (false, String::new(), Some(format!("io error: {e}"))),
        Err(_) => (
            false,
            String::new(),
            Some(format!(
                "browser verifier timed out after {}s",
                req.timeout_secs.max(10)
            )),
        ),
    };

    let report: BrowserVerificationReport = if req.report_out.exists() {
        let raw = std::fs::read_to_string(&req.report_out)?;
        match serde_json::from_str::<BrowserVerificationReport>(&raw) {
            Ok(mut parsed) => {
                parsed.tree_snapshot_sha256 = Some(after.tree_sha256.clone());
                parsed
            }
            Err(e) => {
                return Err(AxisError::VerificationGateFailed {
                    node_id: "VERIF-BROWSER".into(),
                    reason: format!("invalid browser verification report JSON: {e}"),
                });
            }
        }
    } else {
        BrowserVerificationReport {
            url: req.url.clone(),
            tree_snapshot_sha256: Some(after.tree_sha256.clone()),
            pages_checked: Vec::new(),
            viewport_checks: Vec::new(),
            console_errors: Vec::new(),
            network_failures: Vec::new(),
            defects: vec![VerificationDefect {
                severity: DefectSeverity::Critical,
                page_or_area: "browser-runner".into(),
                description: err_detail
                    .clone()
                    .unwrap_or_else(|| "browser verifier produced no report JSON".into()),
            }],
            critical_defects: 1,
            major_defects: 0,
            passed: false,
        }
    };

    graph.browser_verification = Some(report.clone());
    store
        .save_graph_snapshot(&graph, None, "recorded browser verification report")
        .await?;

    let all_reqs: Vec<ReqId> = graph.requirements.keys().cloned().collect();
    let passed_overall =
        process_ok && !tree_mutated && report.passed && report.critical_defects == 0;

    let functional_verdict = if tree_mutated && process_ok {
        EvidenceVerdict::Stale
    } else if passed_overall {
        EvidenceVerdict::Pass
    } else if err_detail.is_some() && !report.passed && report.pages_checked.is_empty() {
        EvidenceVerdict::Unavailable
    } else {
        EvidenceVerdict::Fail
    };

    let visual_ok = passed_overall
        && report.major_defects == 0
        && report.console_errors.is_empty()
        && report.network_failures.is_empty()
        && report.viewport_checks.iter().all(|v| v.passed);

    let visual_verdict = if tree_mutated && process_ok {
        EvidenceVerdict::Stale
    } else if visual_ok {
        EvidenceVerdict::Pass
    } else if functional_verdict == EvidenceVerdict::Unavailable {
        EvidenceVerdict::Unavailable
    } else {
        EvidenceVerdict::Fail
    };

    let func_fresh = if functional_verdict == EvidenceVerdict::Pass {
        EvidenceFreshness::Fresh
    } else {
        EvidenceFreshness::Stale
    };
    let vis_fresh = if visual_verdict == EvidenceVerdict::Pass {
        EvidenceFreshness::Fresh
    } else {
        EvidenceFreshness::Stale
    };

    let _ = &mut command_argv;
    let func_rec = EvidenceRecord {
        id: EvidenceId::generate(),
        run_id: req.run_id.clone(),
        graph_version: graph.version,
        node_id: None,
        req_ids: all_reqs.clone(),
        verif_id: VerifId::new("VERIF-BROWSER"),
        validator_id: "browser-functional".into(),
        command_argv: command_argv.clone(),
        verdict: functional_verdict,
        exit_code: Some(if process_ok { 0 } else { 1 }),
        timed_out: false,
        duration_ms: elapsed_ms,
        tree_snapshot_sha256: Some(after.tree_sha256.clone()),
        file_hashes: after.file_hashes.clone(),
        output_excerpt: excerpt.clone(),
        failure_detail: if functional_verdict == EvidenceVerdict::Pass {
            None
        } else {
            err_detail.clone().or_else(|| {
                Some(format!(
                    "critical_defects={}, pages_checked={}",
                    report.critical_defects,
                    report.pages_checked.len()
                ))
            })
        },
        recorded_at: Utc::now(),
        freshness: func_fresh,
        prev_hash: None,
        record_hash: String::new(),
    };
    let functional_evidence = append_anchored_evidence(config, store, func_rec).await?;

    let vis_rec = EvidenceRecord {
        id: EvidenceId::generate(),
        run_id: req.run_id.clone(),
        graph_version: graph.version,
        node_id: None,
        req_ids: all_reqs,
        verif_id: VerifId::new("VERIF-VISUAL"),
        validator_id: "visual-audit".into(),
        command_argv,
        verdict: visual_verdict,
        exit_code: Some(if visual_ok { 0 } else { 1 }),
        timed_out: false,
        duration_ms: elapsed_ms,
        tree_snapshot_sha256: Some(after.tree_sha256),
        file_hashes: after.file_hashes,
        output_excerpt: excerpt,
        failure_detail: if visual_verdict == EvidenceVerdict::Pass {
            None
        } else {
            err_detail.or_else(|| {
                Some(format!(
                    "console_errors={}, network_failures={}, major_defects={}",
                    report.console_errors.len(),
                    report.network_failures.len(),
                    report.major_defects
                ))
            })
        },
        recorded_at: Utc::now(),
        freshness: vis_fresh,
        prev_hash: None,
        record_hash: String::new(),
    };
    let visual_evidence = append_anchored_evidence(config, store, vis_rec).await?;

    Ok(BrowserVerifyOutcome {
        report,
        functional_evidence,
        visual_evidence,
    })
}

#[allow(clippy::too_many_arguments)]
async fn record_unavailable(
    config: &AxisConfig,
    store: &AxisStore,
    run_id: &RunId,
    graph_version: u32,
    url: &str,
    command_argv: &[String],
    before: &crate::snapshot::WorkspaceSnapshot,
    duration_ms: u64,
    detail: String,
) -> Result<BrowserVerifyOutcome> {
    let report = BrowserVerificationReport {
        url: url.to_string(),
        tree_snapshot_sha256: Some(before.tree_sha256.clone()),
        pages_checked: Vec::new(),
        viewport_checks: Vec::new(),
        console_errors: Vec::new(),
        network_failures: Vec::new(),
        defects: vec![VerificationDefect {
            severity: DefectSeverity::Critical,
            page_or_area: "browser-runtime".into(),
            description: detail.clone(),
        }],
        critical_defects: 1,
        major_defects: 0,
        passed: false,
    };

    let func = append_anchored_evidence(
        config,
        store,
        EvidenceRecord {
            id: EvidenceId::generate(),
            run_id: run_id.clone(),
            graph_version,
            node_id: None,
            req_ids: Vec::new(),
            verif_id: VerifId::new("VERIF-BROWSER"),
            validator_id: "browser-functional".into(),
            command_argv: command_argv.to_vec(),
            verdict: EvidenceVerdict::Unavailable,
            exit_code: None,
            timed_out: false,
            duration_ms,
            tree_snapshot_sha256: Some(before.tree_sha256.clone()),
            file_hashes: before.file_hashes.clone(),
            output_excerpt: String::new(),
            failure_detail: Some(redact_secrets(&detail)),
            recorded_at: Utc::now(),
            freshness: EvidenceFreshness::Invalidated,
            prev_hash: None,
            record_hash: String::new(),
        },
    )
    .await?;

    let vis = append_anchored_evidence(
        config,
        store,
        EvidenceRecord {
            id: EvidenceId::generate(),
            run_id: run_id.clone(),
            graph_version,
            node_id: None,
            req_ids: Vec::new(),
            verif_id: VerifId::new("VERIF-VISUAL"),
            validator_id: "visual-audit".into(),
            command_argv: command_argv.to_vec(),
            verdict: EvidenceVerdict::Unavailable,
            exit_code: None,
            timed_out: false,
            duration_ms,
            tree_snapshot_sha256: Some(before.tree_sha256.clone()),
            file_hashes: before.file_hashes.clone(),
            output_excerpt: String::new(),
            failure_detail: Some(redact_secrets(&detail)),
            recorded_at: Utc::now(),
            freshness: EvidenceFreshness::Invalidated,
            prev_hash: None,
            record_hash: String::new(),
        },
    )
    .await?;

    Ok(BrowserVerifyOutcome {
        report,
        functional_evidence: func,
        visual_evidence: vis,
    })
}

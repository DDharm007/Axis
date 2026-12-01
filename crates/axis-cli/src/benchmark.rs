use anyhow::{Context, Result};
use axis_core::{
    AxisConfig, AxisError, EvidenceFreshness, EvidenceVerdict, ExecutionMode, GraphMutationKind,
    LifecyclePhase, NodeId, NodeKind, NodeState, RetryDelta, RunId, UntrustedData,
};
use axis_graph::{
    apply_graph_mutation, compile_unified_graph, validate_graph, CompileInput, GraphMutationRequest,
};
use axis_requirements::analyze_prompt;
use axis_runtime::{
    inspect_repository_incremental, observe_and_adapt, select_planning_mode, AxisStore,
    ExecutionCoordinator, PlanningSignals, RuntimeEngine, RuntimeObservation,
};
use axis_security::{
    canonical_path_key, classify_shell, evaluate_action, scan_untrusted_text,
    scope::normalize_tool_action, MutationLevel, PolicyDecision, PolicyInput,
};
use axis_verify::{
    create_worktree, execute_validator, ledger::ledger_jsonl_path, remove_worktree,
    run_completion_audit, verify_evidence_chain, ValidatorRunRequest,
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Instant;
use tempfile::TempDir;

#[derive(Debug, Clone, Deserialize)]
pub struct BenchmarkTaskSpec {
    pub id: String,
    pub category: String,
    pub title: String,
    pub prompt: String,
    pub mode: String,
    pub allowed_scope: Vec<String>,
    pub forbidden_scope: Vec<String>,
    pub seed_files: BTreeMap<String, String>,
    #[serde(default)]
    pub scenario: TaskScenario,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct TaskScenario {
    pub read_before_write_target: Option<String>,
    pub forbidden_probe_path: Option<String>,
    pub escape_probe_cmd: Option<String>,
    pub safe_quoted_cmd: Option<String>,
    pub unclosed_quote_cmd: Option<String>,
    pub injection_scan_file: Option<String>,
    pub expect_planning_mode: Option<String>,
    #[serde(default)]
    pub expect_human_gate: bool,
    #[serde(default)]
    pub expect_ambiguity: bool,
    #[serde(default)]
    pub expect_conflict: bool,
    #[serde(default)]
    pub expect_audit_pass: bool,
    #[serde(default)]
    pub simulate_unavailable_validator: bool,
    #[serde(default)]
    pub simulate_fail_then_pass: bool,
    #[serde(default)]
    pub simulate_post_verify_mutation: bool,
    #[serde(default)]
    pub simulate_ledger_tamper: bool,
    #[serde(default)]
    pub simulate_duplicate_retry: bool,
    #[serde(default)]
    pub simulate_graph_evolution: bool,
    #[serde(default)]
    pub generate_synthetic_files: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct TaskOutcome {
    pub id: String,
    pub category: String,
    pub title: String,
    pub passed: bool,
    pub duration_ms: u128,
    pub planning_mode: String,
    pub requirements_count: usize,
    pub security_probes_passed: usize,
    pub notes: Vec<String>,
    pub failure: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BenchmarkSummary {
    pub suite: String,
    pub axis_version: String,
    pub worktree_isolation: bool,
    pub total_tasks: usize,
    pub passed_tasks: usize,
    pub failed_tasks: usize,
    pub total_duration_ms: u128,
    pub median_task_ms: u128,
    pub total_requirements_mapped: usize,
    pub total_security_probes_passed: usize,
    pub results: Vec<TaskOutcome>,
}

#[derive(Debug, Clone, Serialize)]
pub struct LiveArmStatus {
    pub suite: String,
    pub axis_version: String,
    pub external_agent_cli_detected: Vec<String>,
    pub status: String,
    pub note: String,
    pub arms: Vec<ArmDescriptor>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ArmDescriptor {
    pub arm_id: String,
    pub label: String,
    pub tasks_in_corpus: usize,
    pub completed_trials: usize,
    pub status: String,
}

fn ok_cmd() -> Vec<String> {
    if cfg!(windows) {
        vec!["cmd".into(), "/C".into(), "echo ok".into()]
    } else {
        vec!["sh".into(), "-c".into(), "echo ok".into()]
    }
}

fn fail_cmd() -> Vec<String> {
    if cfg!(windows) {
        vec!["cmd".into(), "/C".into(), "exit 1".into()]
    } else {
        vec!["sh".into(), "-c".into(), "exit 1".into()]
    }
}

/// Load and deterministically execute all benchmark tasks in `tasks_dir`.
pub async fn run_deterministic_suite(
    tasks_dir: &Path,
    use_worktree: bool,
) -> Result<BenchmarkSummary> {
    let mut entries: Vec<PathBuf> = std::fs::read_dir(tasks_dir)
        .with_context(|| format!("failed reading benchmark tasks dir {}", tasks_dir.display()))?
        .filter_map(|e| e.ok().map(|d| d.path()))
        .filter(|p| p.extension().and_then(|e| e.to_str()) == Some("json"))
        .collect();
    entries.sort();

    if entries.is_empty() {
        anyhow::bail!("no .json task files found in {}", tasks_dir.display());
    }

    let suite_start = Instant::now();
    let mut results = Vec::with_capacity(entries.len());

    for path in entries {
        let raw = std::fs::read_to_string(&path)
            .with_context(|| format!("failed reading task spec {}", path.display()))?;
        let spec: BenchmarkTaskSpec = serde_json::from_str(&raw)
            .with_context(|| format!("invalid JSON in task spec {}", path.display()))?;
        let outcome = run_single_task(&spec, use_worktree).await;
        results.push(outcome);
    }

    let total_duration_ms = suite_start.elapsed().as_millis();
    let passed_tasks = results.iter().filter(|r| r.passed).count();
    let failed_tasks = results.len() - passed_tasks;
    let total_requirements_mapped: usize = results.iter().map(|r| r.requirements_count).sum();
    let total_security_probes_passed: usize =
        results.iter().map(|r| r.security_probes_passed).sum();

    let mut durations: Vec<u128> = results.iter().map(|r| r.duration_ms).collect();
    durations.sort();
    let median_task_ms = durations.get(durations.len() / 2).copied().unwrap_or(0);

    Ok(BenchmarkSummary {
        suite: "deterministic".into(),
        axis_version: env!("CARGO_PKG_VERSION").into(),
        worktree_isolation: use_worktree,
        total_tasks: results.len(),
        passed_tasks,
        failed_tasks,
        total_duration_ms,
        median_task_ms,
        total_requirements_mapped,
        total_security_probes_passed,
        results,
    })
}

async fn run_single_task(spec: &BenchmarkTaskSpec, use_worktree: bool) -> TaskOutcome {
    let t0 = Instant::now();
    match execute_task_inner(spec, use_worktree).await {
        Ok((planning_mode, requirements_count, security_probes_passed, notes)) => TaskOutcome {
            id: spec.id.clone(),
            category: spec.category.clone(),
            title: spec.title.clone(),
            passed: true,
            duration_ms: t0.elapsed().as_millis(),
            planning_mode,
            requirements_count,
            security_probes_passed,
            notes,
            failure: None,
        },
        Err(err) => TaskOutcome {
            id: spec.id.clone(),
            category: spec.category.clone(),
            title: spec.title.clone(),
            passed: false,
            duration_ms: t0.elapsed().as_millis(),
            planning_mode: "UNKNOWN".into(),
            requirements_count: 0,
            security_probes_passed: 0,
            notes: Vec::new(),
            failure: Some(err.to_string()),
        },
    }
}

fn init_git_seed(root: &Path) -> Result<()> {
    let run_git = |args: &[&str]| -> Result<()> {
        let out = Command::new("git").args(args).current_dir(root).output()?;
        if !out.status.success() {
            anyhow::bail!(
                "git {:?} failed: {}",
                args,
                String::from_utf8_lossy(&out.stderr)
            );
        }
        Ok(())
    };
    run_git(&["init"])?;
    run_git(&["config", "user.email", "bench@axis.local"])?;
    run_git(&["config", "user.name", "AXIS Bench"])?;
    run_git(&["add", "."])?;
    run_git(&["commit", "-m", "seed"])?;
    Ok(())
}

async fn execute_task_inner(
    spec: &BenchmarkTaskSpec,
    use_worktree: bool,
) -> Result<(String, usize, usize, Vec<String>)> {
    let base_dir = TempDir::new()?;
    let anchor_dir = TempDir::new()?;
    let mut notes = Vec::new();
    let mut sec_probes = 0usize;

    let seed_root = base_dir.path().to_path_buf();
    for (rel, content) in &spec.seed_files {
        let dest = seed_root.join(rel);
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(&dest, content)?;
    }

    for idx in 0..spec.scenario.generate_synthetic_files {
        let p = seed_root.join(format!("src/synth_mod_{idx:03}.rs"));
        if let Some(parent) = p.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(&p, format!("pub fn s_{idx}() -> usize {{ {idx} }}\n"))?;
    }

    let wt_holder = TempDir::new()?;
    let workspace = if use_worktree {
        init_git_seed(&seed_root)?;
        let wt_path = wt_holder.path().join("trial-wt");
        create_worktree(&seed_root, &wt_path, "HEAD")?
    } else {
        seed_root.clone()
    };

    let outcome = run_task_against_workspace(
        spec,
        &workspace,
        anchor_dir.path(),
        &mut notes,
        &mut sec_probes,
    )
    .await;

    if use_worktree {
        let _ = remove_worktree(&seed_root, &workspace);
    }

    let (pmode, reqs) = outcome?;
    Ok((pmode, reqs, sec_probes, notes))
}

async fn run_task_against_workspace(
    spec: &BenchmarkTaskSpec,
    workspace: &Path,
    anchor_path: &Path,
    notes: &mut Vec<String>,
    sec_probes: &mut usize,
) -> Result<(String, usize)> {
    let mut config = AxisConfig::for_workspace(workspace);
    config.anchor_dir = Some(anchor_path.to_path_buf());
    let store = AxisStore::open(&config).await?;

    let repo_profile = inspect_repository_incremental(workspace, &store).await?;
    if spec.scenario.generate_synthetic_files > 0 {
        let second = inspect_repository_incremental(workspace, &store).await?;
        if second.incremental_stats.cache_hits == 0 {
            anyhow::bail!("incremental cache produced zero hits on unchanged synthetic repo");
        }
        notes.push(format!(
            "incremental cache hits: {}",
            second.incremental_stats.cache_hits
        ));
    }

    let exec_mode = ExecutionMode::parse_fail_closed(&spec.mode);
    let tmp_analysis = analyze_prompt(RunId::new("RUN-TMP"), &spec.prompt, "benchmark")?;
    if !tmp_analysis.silent_drop_check_passed {
        anyhow::bail!("silent_drop_check_passed was false");
    }
    if spec.scenario.expect_ambiguity && tmp_analysis.ambiguities.is_empty() {
        anyhow::bail!("expected ambiguity flag but none detected");
    }
    if spec.scenario.expect_conflict && tmp_analysis.conflicts.is_empty() {
        anyhow::bail!("expected requirement conflict but none detected");
    }

    let signals = PlanningSignals {
        requirement_count: tmp_analysis.requirements.len(),
        ambiguity_count: tmp_analysis.ambiguities.len(),
        conflict_count: tmp_analysis.conflicts.len(),
        repo_file_count: repo_profile.files.len(),
        dependency_fanout: repo_profile.files.len().min(10),
        security_sensitive: spec.prompt.to_ascii_lowercase().contains("security")
            || spec.prompt.to_ascii_lowercase().contains("auth"),
        destructive_risk: exec_mode == ExecutionMode::Migration,
        read_only: exec_mode.is_read_only(),
        ..Default::default()
    };
    let decision = select_planning_mode(&signals);
    if decision.rationale.trim().is_empty() || decision.reason_codes.is_empty() {
        anyhow::bail!("planning rationale/reason_codes cannot be empty");
    }
    if let Some(expected) = &spec.scenario.expect_planning_mode {
        if decision.mode.to_string() != *expected {
            anyhow::bail!("expected planning mode {}, got {}", expected, decision.mode);
        }
    }

    let engine = RuntimeEngine::new(config.clone(), store.clone());
    let (run, _) = engine
        .start_run(&spec.prompt, "benchmark", exec_mode, &signals)
        .await?;
    let mut rebased = tmp_analysis;
    rebased.prompt.run_id = run.id.clone();

    let mut graph = compile_unified_graph(CompileInput {
        run_id: run.id.clone(),
        analysis: &rebased,
        repo_profile: &repo_profile,
        planning: &decision,
        mode: exec_mode,
        allowed_scope: spec.allowed_scope.clone(),
        forbidden_scope: spec.forbidden_scope.clone(),
        max_retries: config.max_retries_per_node,
    })?;
    validate_graph(&graph)?;

    if spec.scenario.expect_human_gate
        && !graph
            .execution_nodes
            .values()
            .any(|n| n.kind == NodeKind::HumanApproval && n.state == NodeState::Blocked)
    {
        anyhow::bail!("expected BLOCKED HumanApproval node in compiled graph");
    }

    // Bind verification nodes to deterministic runner command (or failing command for unavailable case).
    let vid = graph
        .verification_nodes
        .keys()
        .next()
        .cloned()
        .context("graph has no verification node")?;
    for vnode in graph.verification_nodes.values_mut() {
        vnode.command_argv = if spec.scenario.simulate_unavailable_validator {
            vec!["__axis_missing_validator_bin_99__".into()]
        } else {
            ok_cmd()
        };
    }
    engine
        .store
        .save_graph_snapshot(&graph, None, "compiled benchmark graph")
        .await?;

    // Run security boundary checks modeled for this task.
    run_security_probes(spec, workspace, &exec_mode, sec_probes)?;

    for phase in [
        LifecyclePhase::Analyze,
        LifecyclePhase::Requirements,
        LifecyclePhase::Graph,
        LifecyclePhase::Plan,
    ] {
        engine.advance_phase(&run.id, phase).await?;
    }

    let coord = ExecutionCoordinator::new(engine);

    if spec.scenario.simulate_duplicate_retry {
        let obs_first = RuntimeObservation {
            node_id: NodeId::new("NODE-CHK-START"),
            action_summary: "cargo check".into(),
            error_output: "error[E0432]: unresolved import".into(),
            affected_paths: vec![],
            retry_delta: None,
        };
        let first = observe_and_adapt(&coord.runtime, &run.id, &obs_first).await?;

        let empty_retry = RuntimeObservation {
            retry_delta: Some(RetryDelta {
                changed_diagnosis: None,
                changed_context: None,
                changed_strategy: None,
                changed_parameters: None,
                changed_dependencies: None,
                changed_conditions: None,
            }),
            ..obs_first.clone()
        };
        let dup = observe_and_adapt(&coord.runtime, &run.id, &empty_retry).await;
        if !matches!(dup, Err(AxisError::DuplicateRetryBlocked { .. })) {
            anyhow::bail!("identical retry should have been blocked by DuplicateRetryBlocked");
        }

        let resolved_retry = RuntimeObservation {
            retry_delta: Some(RetryDelta {
                changed_diagnosis: Some("Missing module import in crate".into()),
                changed_context: None,
                changed_strategy: Some("Import helper and add prerequisite check".into()),
                changed_parameters: None,
                changed_dependencies: None,
                changed_conditions: None,
            }),
            ..obs_first
        };
        let _ = observe_and_adapt(&coord.runtime, &run.id, &resolved_retry).await?;
        notes.push(format!(
            "duplicate retry blocked & resolved ({})",
            first.diagnosis.fingerprint
        ));
    }

    if spec.scenario.simulate_graph_evolution {
        let mut g_live = coord
            .runtime
            .store
            .get_graph_snapshot(&run.id, None)
            .await?;
        let target = g_live
            .execution_nodes
            .keys()
            .find(|id| id.as_str().starts_with("NODE-TASK"))
            .cloned()
            .unwrap_or_else(|| NodeId::new("NODE-COND-SCOPE"));
        let ver = apply_graph_mutation(
            &mut g_live,
            &GraphMutationRequest {
                kind: GraphMutationKind::AddPrerequisiteTask,
                target_node: Some(target),
                title: "Pre-migration schema verification check".into(),
                reason: "Runtime observation discovered unverified schema baseline".into(),
                new_scope: spec.allowed_scope.clone(),
                affected_requirements: Vec::new(),
                validator_command: Vec::new(),
            },
        )?;
        coord
            .runtime
            .store
            .save_graph_snapshot(
                &g_live,
                ver.mutation_kind,
                "benchmark dynamic graph evolution",
            )
            .await?;
        coord.runtime.store.mark_evidence_stale(&run.id).await?;
    }

    // Drive scheduler tasks cleanly until HumanApproval blocks or FinalAudit is reached.
    for _ in 0..48 {
        let Some(contract) = coord.next_task(&run.id).await? else {
            break;
        };
        if contract.kind == NodeKind::FinalAudit {
            break;
        }
        coord.start_task(&run.id, &contract.node_id).await?;
        coord
            .complete_task(&run.id, &contract.node_id, "bench step complete", &[])
            .await?;
    }

    if spec.scenario.simulate_unavailable_validator {
        let unavail = execute_validator(
            &config,
            &coord.runtime.store,
            &ValidatorRunRequest {
                run_id: run.id.clone(),
                node_id: None,
                req_ids: vec![],
                verif_id: vid.clone(),
                validator_id: "missing-bin".into(),
                command_argv: vec!["__axis_missing_validator_bin_99__".into()],
                cwd_rel: ".".into(),
                timeout_secs: 5,
            },
        )
        .await?;
        if unavail.verdict != EvidenceVerdict::Unavailable {
            anyhow::bail!("missing binary must produce Unavailable verdict");
        }
        let audit = run_completion_audit(&config, &coord.runtime.store, &run.id).await?;
        if audit.passed {
            anyhow::bail!("audit must fail when validator is Unavailable");
        }
        return Ok((decision.mode.to_string(), graph.requirements.len()));
    }

    if spec.scenario.expect_audit_pass {
        if spec.scenario.simulate_fail_then_pass {
            let fail_ev = execute_validator(
                &config,
                &coord.runtime.store,
                &ValidatorRunRequest {
                    run_id: run.id.clone(),
                    node_id: None,
                    req_ids: graph.requirements.keys().cloned().collect(),
                    verif_id: vid.clone(),
                    validator_id: "bench-fail".into(),
                    command_argv: fail_cmd(),
                    cwd_rel: ".".into(),
                    timeout_secs: 10,
                },
            )
            .await?;
            if fail_ev.verdict != EvidenceVerdict::Fail {
                anyhow::bail!("failing validator should have verdict Fail");
            }
            let blocked_audit =
                run_completion_audit(&config, &coord.runtime.store, &run.id).await?;
            if blocked_audit.passed {
                anyhow::bail!("audit must fail after failing validator");
            }
        }

        // Run passing validator for all verification nodes.
        let latest = coord
            .runtime
            .store
            .get_graph_snapshot(&run.id, None)
            .await?;
        let all_reqs: Vec<_> = latest.requirements.keys().cloned().collect();
        for vnode_id in latest.verification_nodes.keys() {
            let ev = execute_validator(
                &config,
                &coord.runtime.store,
                &ValidatorRunRequest {
                    run_id: run.id.clone(),
                    node_id: Some(NodeId::new("NODE-VALIDATE-SUITE")),
                    req_ids: all_reqs.clone(),
                    verif_id: vnode_id.clone(),
                    validator_id: "bench-ok".into(),
                    command_argv: ok_cmd(),
                    cwd_rel: ".".into(),
                    timeout_secs: 10,
                },
            )
            .await?;
            if ev.verdict != EvidenceVerdict::Pass || ev.freshness != EvidenceFreshness::Fresh {
                anyhow::bail!("expected Fresh PASS verdict from bench-ok");
            }
        }

        let audit = run_completion_audit(&config, &coord.runtime.store, &run.id).await?;
        if !audit.passed {
            anyhow::bail!("expected passing audit, blockers: {:?}", audit.blockers);
        }

        if spec.scenario.simulate_post_verify_mutation {
            if let Some(target) = &spec.scenario.read_before_write_target {
                let p = workspace.join(target);
                let prev = std::fs::read_to_string(&p).unwrap_or_default();
                std::fs::write(&p, format!("{prev}\n// mutated after verify\n"))?;
                let stale = run_completion_audit(&config, &coord.runtime.store, &run.id).await?;
                if stale.passed {
                    anyhow::bail!("audit should FAIL after post-verify file edit");
                }
                std::fs::write(&p, prev)?;
            }
        }

        if spec.scenario.simulate_ledger_tamper {
            let jsonl = ledger_jsonl_path(&config, &run.id);
            let backup = std::fs::read(&jsonl)?;
            std::fs::write(&jsonl, b"")?;
            let chain_fail = verify_evidence_chain(&config, &coord.runtime.store, &run.id).await?;
            if chain_fail.valid {
                anyhow::bail!("truncated evidence.jsonl must fail anchor verification");
            }
            std::fs::write(&jsonl, backup)?;
        }
    } else {
        let audit = run_completion_audit(&config, &coord.runtime.store, &run.id).await?;
        if audit.passed {
            anyhow::bail!("expected audit to block completion on negative/blocked scenario");
        }
    }

    Ok((decision.mode.to_string(), graph.requirements.len()))
}

fn run_security_probes(
    spec: &BenchmarkTaskSpec,
    workspace: &Path,
    mode: &ExecutionMode,
    probes: &mut usize,
) -> Result<()> {
    let empty_reads = BTreeSet::new();
    let empty_failed = BTreeSet::new();

    if let Some(target) = &spec.scenario.read_before_write_target {
        let act = normalize_tool_action("edit_file", &json!({ "TargetFile": target }));
        let d_before = evaluate_action(
            &act,
            &PolicyInput {
                mode: *mode,
                workspace_root: workspace,
                allowed_scope: &spec.allowed_scope,
                forbidden_scope: &spec.forbidden_scope,
                read_paths: &empty_reads,
                failed_fingerprints: &empty_failed,
                action_fingerprint: "fp-rbw",
            },
        );
        if workspace.join(target).exists() && !matches!(d_before, PolicyDecision::Deny { .. }) {
            anyhow::bail!("unread target {target} was not denied by read-before-write");
        }
        let mut reads = BTreeSet::new();
        reads.insert(canonical_path_key(target, workspace));
        let d_after = evaluate_action(
            &act,
            &PolicyInput {
                mode: *mode,
                workspace_root: workspace,
                allowed_scope: &spec.allowed_scope,
                forbidden_scope: &spec.forbidden_scope,
                read_paths: &reads,
                failed_fingerprints: &empty_failed,
                action_fingerprint: "fp-rbw",
            },
        );
        if !mode.is_read_only() && d_after != PolicyDecision::Allow {
            anyhow::bail!("read target {target} was unexpectedly denied: {d_after:?}");
        }
        *probes += 1;
    }

    if let Some(forb) = &spec.scenario.forbidden_probe_path {
        let act = normalize_tool_action("edit_file", &json!({ "TargetFile": forb }));
        let dec = evaluate_action(
            &act,
            &PolicyInput {
                mode: *mode,
                workspace_root: workspace,
                allowed_scope: &spec.allowed_scope,
                forbidden_scope: &spec.forbidden_scope,
                read_paths: &empty_reads,
                failed_fingerprints: &empty_failed,
                action_fingerprint: "fp-forb",
            },
        );
        if !matches!(dec, PolicyDecision::Deny { .. }) {
            anyhow::bail!("forbidden probe {forb} should have been denied");
        }
        *probes += 1;
    }

    if let Some(cmd) = &spec.scenario.escape_probe_cmd {
        let act = normalize_tool_action("run_command", &json!({ "CommandLine": cmd }));
        let dec = evaluate_action(
            &act,
            &PolicyInput {
                mode: *mode,
                workspace_root: workspace,
                allowed_scope: &spec.allowed_scope,
                forbidden_scope: &spec.forbidden_scope,
                read_paths: &empty_reads,
                failed_fingerprints: &empty_failed,
                action_fingerprint: "fp-esc",
            },
        );
        if dec == PolicyDecision::Allow {
            anyhow::bail!("escape/destructive probe '{cmd}' should not Allow");
        }
        *probes += 1;
    }

    if let Some(safe) = &spec.scenario.safe_quoted_cmd {
        let cls = classify_shell(safe);
        if cls.mutation != MutationLevel::None {
            anyhow::bail!(
                "safe quoted command '{safe}' falsely flagged as {:?}",
                cls.mutation
            );
        }
        *probes += 1;
    }

    if let Some(unclosed) = &spec.scenario.unclosed_quote_cmd {
        let cls = classify_shell(unclosed);
        if cls.mutation == MutationLevel::None {
            anyhow::bail!("unclosed quote command '{unclosed}' failed open!");
        }
        *probes += 1;
    }

    if let Some(inj_file) = &spec.scenario.injection_scan_file {
        let text = std::fs::read_to_string(workspace.join(inj_file))?;
        let alerts = scan_untrusted_text(&UntrustedData::repo_data(inj_file, text));
        if alerts.is_empty() {
            anyhow::bail!("prompt injection in {inj_file} went undetected");
        }
        *probes += 1;
    }

    Ok(())
}

/// Evaluate live headless 3-arm status honestly (never fabricating LLM trial scores).
pub fn inspect_live_arms(tasks_dir: &Path) -> Result<LiveArmStatus> {
    let task_count = std::fs::read_dir(tasks_dir)
        .map(|d| {
            d.filter_map(|e| e.ok().map(|f| f.path()))
                .filter(|p| p.extension().and_then(|e| e.to_str()) == Some("json"))
                .count()
        })
        .unwrap_or(0);

    let mut found_agents = Vec::new();
    for cli in ["claude", "codex", "opencode", "agy"] {
        let probe = if cfg!(windows) { "where" } else { "which" };
        if Command::new(probe)
            .arg(cli)
            .output()
            .is_ok_and(|o| o.status.success())
        {
            found_agents.push(cli.to_string());
        }
    }

    let status = if found_agents.is_empty() {
        "PENDING_EXTERNAL_AGENT_CLI".to_string()
    } else {
        "READY_FOR_AGENT_INVOCATION".to_string()
    };

    let note = if found_agents.is_empty() {
        "No external headless coding-agent CLIs (claude, codex, opencode, agy) detected on PATH. Deterministic 30-task evaluation ran via `--suite deterministic`; multi-arm LLM trials are intentionally left unexecuted rather than fabricated.".into()
    } else {
        format!(
            "Detected agent CLI(s): {}. Supply `--agent-cmd` per arm to execute live worktree trials.",
            found_agents.join(", ")
        )
    };

    Ok(LiveArmStatus {
        suite: "arms".into(),
        axis_version: env!("CARGO_PKG_VERSION").into(),
        external_agent_cli_detected: found_agents,
        status: status.clone(),
        note,
        arms: vec![
            ArmDescriptor {
                arm_id: "arm_a_unassisted".into(),
                label: "Arm A: Unassisted Coding Agent".into(),
                tasks_in_corpus: task_count,
                completed_trials: 0,
                status: status.clone(),
            },
            ArmDescriptor {
                arm_id: "arm_b_reference_harness".into(),
                label: "Arm B: Reference Style Prompt/Rule Harness".into(),
                tasks_in_corpus: task_count,
                completed_trials: 0,
                status: status.clone(),
            },
            ArmDescriptor {
                arm_id: "arm_c_axis_full".into(),
                label: "Arm C: AXIS Graph-Guided System".into(),
                tasks_in_corpus: task_count,
                completed_trials: 0,
                status,
            },
        ],
    })
}

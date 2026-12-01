use axis_core::{
    AgentId, AxisConfig, AxisError, EvidenceVerdict, ExecutionMode, NodeId, NodeKind, NodeState,
    ReqId, RunId, VerifId,
};
use axis_graph::{compile_unified_graph, CompileInput};
use axis_repo::inspect_repository;
use axis_requirements::analyze_prompt;
use axis_runtime::{
    select_planning_mode, AxisStore, ExecutionCoordinator, PlanningSignals, RuntimeEngine,
};
use axis_verify::ledger::ledger_jsonl_path;
use axis_verify::{
    acquire_file_lock, check_scope_overlap, delegate_contract, execute_validator,
    run_completion_audit, verify_evidence_chain, ValidatorRunRequest,
};
use tempfile::TempDir;

fn cmd_ok() -> Vec<String> {
    if cfg!(windows) {
        vec!["cmd".into(), "/C".into(), "echo ok".into()]
    } else {
        vec!["sh".into(), "-c".into(), "echo ok".into()]
    }
}

fn cmd_fail() -> Vec<String> {
    if cfg!(windows) {
        vec!["cmd".into(), "/C".into(), "exit 1".into()]
    } else {
        vec!["sh".into(), "-c".into(), "exit 1".into()]
    }
}

#[tokio::test]
async fn fresh_validator_pass_unlocks_audit_and_mutation_invalidates_evidence() {
    let dir = TempDir::new().unwrap();
    let anchor_dir = TempDir::new().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join("src")).unwrap();
    std::fs::write(root.join("src/lib.rs"), "pub fn ok() -> bool { true }\n").unwrap();

    let mut config = AxisConfig::for_workspace(root);
    config.anchor_dir = Some(anchor_dir.path().to_path_buf());
    let store = AxisStore::open(&config).await.unwrap();
    let repo_profile = inspect_repository(root).unwrap();
    let analysis = analyze_prompt(RunId::new("RUN-TMP"), "Update `src/lib.rs`.", "test").unwrap();
    let signals = PlanningSignals {
        requirement_count: analysis.requirements.len(),
        ..Default::default()
    };
    let decision = select_planning_mode(&signals);
    let runtime = RuntimeEngine::new(config.clone(), store);
    let (run, _) = runtime
        .start_run(
            "Update `src/lib.rs`.",
            "test",
            ExecutionMode::Implement,
            &signals,
        )
        .await
        .unwrap();

    let mut rebased = analysis;
    rebased.prompt.run_id = run.id.clone();
    let mut graph = compile_unified_graph(CompileInput {
        run_id: run.id.clone(),
        analysis: &rebased,
        repo_profile: &repo_profile,
        planning: &decision,
        mode: ExecutionMode::Implement,
        allowed_scope: vec!["src/".into()],
        forbidden_scope: vec![],
        max_retries: 2,
    })
    .unwrap();
    // Bind discovered VERIF-001 to cmd_ok so validator runs deterministically without external toolchains.
    let vid = graph.verification_nodes.keys().next().unwrap().clone();
    graph.verification_nodes.get_mut(&vid).unwrap().command_argv = cmd_ok();
    runtime
        .store
        .save_graph_snapshot(&graph, None, "compiled")
        .await
        .unwrap();

    for phase in [
        axis_core::LifecyclePhase::Analyze,
        axis_core::LifecyclePhase::Requirements,
        axis_core::LifecyclePhase::Graph,
        axis_core::LifecyclePhase::Plan,
    ] {
        runtime.advance_phase(&run.id, phase).await.unwrap();
    }

    let coord =
        ExecutionCoordinator::new(RuntimeEngine::new(config.clone(), runtime.store.clone()));
    for _ in 0..32 {
        let Some(contract) = coord.next_task(&run.id).await.unwrap() else {
            break;
        };
        if contract.kind == NodeKind::FinalAudit {
            break;
        }
        coord.start_task(&run.id, &contract.node_id).await.unwrap();
        coord
            .complete_task(&run.id, &contract.node_id, "done", &[])
            .await
            .unwrap();
    }

    // 1. Audit MUST FAIL while no validator evidence has been recorded (Completed != Verified).
    let pre_audit = run_completion_audit(&config, &coord.runtime.store, &run.id)
        .await
        .unwrap();
    assert!(!pre_audit.passed);
    assert!(!pre_audit.blockers.is_empty());

    // 2. Failing validator MUST NOT pass audit!
    let fail_ev = execute_validator(
        &config,
        &coord.runtime.store,
        &ValidatorRunRequest {
            run_id: run.id.clone(),
            node_id: Some(NodeId::new("NODE-VALIDATE-SUITE")),
            req_ids: rebased.requirements.iter().map(|r| r.id.clone()).collect(),
            verif_id: vid.clone(),
            validator_id: "unit".into(),
            command_argv: cmd_fail(),
            cwd_rel: ".".into(),
            timeout_secs: 10,
        },
    )
    .await
    .unwrap();
    assert_eq!(fail_ev.verdict, EvidenceVerdict::Fail);
    let fail_audit = run_completion_audit(&config, &coord.runtime.store, &run.id)
        .await
        .unwrap();
    assert!(!fail_audit.passed);

    // 3. Passing validator produces Fresh PASS + unlocks VERIFIED + passes completion audit!
    let pass_ev = execute_validator(
        &config,
        &coord.runtime.store,
        &ValidatorRunRequest {
            run_id: run.id.clone(),
            node_id: Some(NodeId::new("NODE-VALIDATE-SUITE")),
            req_ids: rebased.requirements.iter().map(|r| r.id.clone()).collect(),
            verif_id: vid.clone(),
            validator_id: "unit".into(),
            command_argv: cmd_ok(),
            cwd_rel: ".".into(),
            timeout_secs: 10,
        },
    )
    .await
    .unwrap();
    assert_eq!(pass_ev.verdict, EvidenceVerdict::Pass);
    let ok_audit = run_completion_audit(&config, &coord.runtime.store, &run.id)
        .await
        .unwrap();
    assert!(ok_audit.passed, "audit blockers: {:?}", ok_audit.blockers);
    let latest_graph = coord
        .runtime
        .store
        .get_graph_snapshot(&run.id, None)
        .await
        .unwrap();
    assert_eq!(
        latest_graph.execution_nodes[&NodeId::new("NODE-TASK-001")].state,
        NodeState::Verified
    );

    // 4. Editing a source file AFTER passing validator invalidates freshness -> subsequent audit MUST FAIL!
    std::fs::write(root.join("src/lib.rs"), "pub fn ok() -> bool { false }\n").unwrap();
    let stale_audit = run_completion_audit(&config, &coord.runtime.store, &run.id)
        .await
        .unwrap();
    assert!(!stale_audit.passed);
    let demoted = coord
        .runtime
        .store
        .get_graph_snapshot(&run.id, None)
        .await
        .unwrap();
    assert_eq!(
        demoted.execution_nodes[&NodeId::new("NODE-TASK-001")].state,
        NodeState::Completed
    );

    // 5. Tampering with evidence.jsonl on disk is caught by chain verification against external anchor!
    let jsonl = ledger_jsonl_path(&config, &run.id);
    std::fs::write(&jsonl, "").unwrap();
    let chain = verify_evidence_chain(&config, &coord.runtime.store, &run.id)
        .await
        .unwrap();
    assert!(!chain.valid);
}

#[tokio::test]
async fn multi_agent_delegation_guards_scope_escalation_and_file_locks() {
    let dir = TempDir::new().unwrap();
    let root = dir.path();
    let store = AxisStore::open_in_memory().await.unwrap();
    let config = AxisConfig::for_workspace(root);
    let runtime = RuntimeEngine::new(config, store);
    let (run, _) = runtime
        .start_run(
            "Multi agent test",
            "test",
            ExecutionMode::Implement,
            &PlanningSignals::default(),
        )
        .await
        .unwrap();

    // Read-only parent cannot delegate mutating child.
    let esc = delegate_contract(
        &run.id,
        &NodeId::new("NODE-1"),
        ExecutionMode::Review,
        ExecutionMode::Implement,
        &["src/".into()],
        &[],
        &["src/".into()],
        &[ReqId::new("REQ-001")],
        &[ReqId::new("REQ-001")],
        root,
        false,
        1000,
    );
    assert!(matches!(esc, Err(AxisError::SecurityViolation(_))));

    // Scope escape rejected.
    let escape = delegate_contract(
        &run.id,
        &NodeId::new("NODE-1"),
        ExecutionMode::Implement,
        ExecutionMode::Implement,
        &["src/".into()],
        &[],
        &["../etc".into()],
        &[ReqId::new("REQ-001")],
        &[ReqId::new("REQ-001")],
        root,
        true,
        1000,
    );
    assert!(matches!(escape, Err(AxisError::ScopeViolation { .. })));

    // Sequential fallback disclosure when host lacks parallel subagents.
    let child = delegate_contract(
        &run.id,
        &NodeId::new("NODE-1"),
        ExecutionMode::Implement,
        ExecutionMode::Implement,
        &["src/".into()],
        &[],
        &["src/api.rs".into()],
        &[ReqId::new("REQ-001")],
        &[ReqId::new("REQ-001")],
        root,
        false,
        1000,
    )
    .unwrap();
    assert_eq!(child.execution_mode_label, "sequential-fallback");

    // Scope overlap & file locks prevent simultaneous conflicting edits.
    assert!(check_scope_overlap(
        &["src/".into()],
        &["src/api.rs".into()],
        root
    ));
    assert!(!check_scope_overlap(
        &["src/api.rs".into()],
        &["tests/".into()],
        root
    ));

    let a1 = AgentId::new("AGENT-1");
    let a2 = AgentId::new("AGENT-2");
    acquire_file_lock(&runtime.store, &run.id, &a1, "src/api.rs", root)
        .await
        .unwrap();
    let conflict = acquire_file_lock(&runtime.store, &run.id, &a2, "src/api.rs", root).await;
    assert!(matches!(conflict, Err(AxisError::SecurityViolation(_))));
}

#[tokio::test]
async fn unavailable_validator_never_passes() {
    let dir = TempDir::new().unwrap();
    let mut config = AxisConfig::for_workspace(dir.path());
    config.anchor_dir = Some(dir.path().join(".anchors"));
    let store = AxisStore::open(&config).await.unwrap();
    let runtime = RuntimeEngine::new(config.clone(), store);
    let (run, _) = runtime
        .start_run(
            "Test unavailable",
            "test",
            ExecutionMode::Implement,
            &PlanningSignals::default(),
        )
        .await
        .unwrap();

    let ev = execute_validator(
        &config,
        &runtime.store,
        &ValidatorRunRequest {
            run_id: run.id,
            node_id: None,
            req_ids: vec![],
            verif_id: VerifId::new("VERIF-MISSING"),
            validator_id: "missing-bin".into(),
            command_argv: vec!["nonexistent_axis_binary_xyz_999".into()],
            cwd_rel: ".".into(),
            timeout_secs: 5,
        },
    )
    .await
    .unwrap();
    assert_eq!(ev.verdict, EvidenceVerdict::Unavailable);
}

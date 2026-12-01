use axis_core::{AxisConfig, AxisError, ExecutionMode, NodeId, NodeState, RetryDelta, RunId};
use axis_graph::{compile_unified_graph, CompileInput};
use axis_requirements::analyze_prompt;
use axis_runtime::{
    inspect_repository_incremental, observe_and_adapt, select_planning_mode, AxisStore,
    ExecutionCoordinator, PlanningSignals, RuntimeEngine, RuntimeObservation,
};
use tempfile::TempDir;

#[tokio::test]
async fn sqlite_incremental_repo_cache_skips_unchanged_files() {
    let dir = TempDir::new().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join("src")).unwrap();
    std::fs::write(root.join("src/a.rs"), "pub fn alpha() {}\n").unwrap();
    std::fs::write(root.join("src/b.rs"), "pub fn beta() {}\n").unwrap();

    let config = AxisConfig::for_workspace(root);
    let store = AxisStore::open(&config).await.unwrap();

    let first = inspect_repository_incremental(root, &store).await.unwrap();
    assert_eq!(first.incremental_stats.total_files, 2);
    assert_eq!(first.incremental_stats.reindexed_files, 2);
    assert_eq!(first.incremental_stats.cache_hits, 0);

    let second = inspect_repository_incremental(root, &store).await.unwrap();
    assert_eq!(second.incremental_stats.cache_hits, 2);
    assert_eq!(second.incremental_stats.reindexed_files, 0);
}

#[tokio::test]
async fn recovery_diagnoses_blocks_duplicate_retry_and_adapts_with_delta() {
    let dir = TempDir::new().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join("src")).unwrap();
    std::fs::write(
        root.join("Cargo.toml"),
        "[package]\nname=\"demo\"\nversion=\"0.1.0\"\n",
    )
    .unwrap();
    std::fs::write(root.join("src/lib.rs"), "pub fn run() {}\n").unwrap();

    let config = AxisConfig::for_workspace(root);
    let store = AxisStore::open(&config).await.unwrap();
    let repo_profile = inspect_repository_incremental(root, &store).await.unwrap();
    let analysis = analyze_prompt(
        RunId::new("RUN-TMP"),
        "Implement feature in `src/lib.rs`.",
        "test",
    )
    .unwrap();
    let signals = PlanningSignals {
        requirement_count: analysis.requirements.len(),
        ..Default::default()
    };
    let decision = select_planning_mode(&signals);
    let runtime = RuntimeEngine::new(config.clone(), store);
    let (run, _) = runtime
        .start_run(
            "Implement feature in `src/lib.rs`.",
            "test",
            ExecutionMode::Implement,
            &signals,
        )
        .await
        .unwrap();

    let mut rebased = analysis;
    rebased.prompt.run_id = run.id.clone();
    let graph = compile_unified_graph(CompileInput {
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
    runtime
        .store
        .save_graph_snapshot(&graph, None, "compiled")
        .await
        .unwrap();
    runtime
        .advance_phase(&run.id, axis_core::LifecyclePhase::Analyze)
        .await
        .unwrap();
    runtime
        .advance_phase(&run.id, axis_core::LifecyclePhase::Requirements)
        .await
        .unwrap();
    runtime
        .advance_phase(&run.id, axis_core::LifecyclePhase::Graph)
        .await
        .unwrap();
    runtime
        .advance_phase(&run.id, axis_core::LifecyclePhase::Plan)
        .await
        .unwrap();

    // Advance NODE-CHK-START -> NODE-PLAN-DECISION -> NODE-COND-SCOPE -> NODE-TASK-001
    let coord = ExecutionCoordinator::new(RuntimeEngine::new(config, runtime.store.clone()));
    for id in ["NODE-CHK-START", "NODE-PLAN-DECISION", "NODE-COND-SCOPE"] {
        let nid = NodeId::new(id);
        coord.start_task(&run.id, &nid).await.unwrap();
        coord.complete_task(&run.id, &nid, "ok", &[]).await.unwrap();
    }
    let task_id = NodeId::new("NODE-TASK-001");
    coord.start_task(&run.id, &task_id).await.unwrap();

    // First failure: missing dependency -> evolves graph with prerequisite NODE-DYN-001.
    let outcome1 = observe_and_adapt(
        &coord.runtime,
        &run.id,
        &RuntimeObservation {
            node_id: task_id.clone(),
            action_summary: "cargo test".into(),
            error_output: "error: unresolved import `serde_yaml` (missing dependency)".into(),
            affected_paths: vec!["Cargo.toml".into()],
            retry_delta: None,
        },
    )
    .await
    .unwrap();
    assert_eq!(outcome1.replanned_mode, "REPLAN");
    assert_eq!(outcome1.graph_version.version, 9);

    // Repeating the identical failure WITHOUT a RetryDelta MUST be blocked!
    let dup_err = observe_and_adapt(
        &coord.runtime,
        &run.id,
        &RuntimeObservation {
            node_id: task_id.clone(),
            action_summary: "cargo test".into(),
            error_output: "error: unresolved import `serde_yaml` (missing dependency)".into(),
            affected_paths: vec![],
            retry_delta: None,
        },
    )
    .await
    .expect_err("identical retry without delta must be blocked");
    assert!(matches!(dup_err, AxisError::DuplicateRetryBlocked { .. }));

    // Supplying a meaningful RetryDelta unlocks recovery attempt 2.
    let outcome2 = observe_and_adapt(
        &coord.runtime,
        &run.id,
        &RuntimeObservation {
            node_id: task_id.clone(),
            action_summary: "cargo test".into(),
            error_output: "error: unresolved import `serde_yaml` (missing dependency)".into(),
            affected_paths: vec!["Cargo.toml".into()],
            retry_delta: Some(RetryDelta {
                changed_diagnosis: Some("Added serde_yaml prerequisite to Cargo.toml".into()),
                changed_context: None,
                changed_strategy: Some("Update dependencies before running tests".into()),
                changed_parameters: None,
                changed_dependencies: None,
                changed_conditions: None,
            }),
        },
    )
    .await
    .unwrap();
    assert!(outcome2.graph_version.version > outcome1.graph_version.version);

    // Exceeding max_retries=2 triggers RetryBudgetExhausted and blocks the node.
    let budget_err = observe_and_adapt(
        &coord.runtime,
        &run.id,
        &RuntimeObservation {
            node_id: task_id.clone(),
            action_summary: "cargo test".into(),
            error_output: "error: unresolved import `serde_yaml` (missing dependency)".into(),
            affected_paths: vec![],
            retry_delta: Some(RetryDelta {
                changed_diagnosis: Some("Attempt 3".into()),
                changed_context: None,
                changed_strategy: None,
                changed_parameters: None,
                changed_dependencies: None,
                changed_conditions: None,
            }),
        },
    )
    .await
    .expect_err("must exhaust retry budget");
    assert!(matches!(budget_err, AxisError::RetryBudgetExhausted { .. }));

    let final_graph = coord
        .runtime
        .store
        .get_graph_snapshot(&run.id, None)
        .await
        .unwrap();
    assert_eq!(
        final_graph.execution_nodes[&task_id].state,
        NodeState::Blocked
    );
}

use axis_core::{
    sha256_str, AxisConfig, AxisError, EvidenceFreshness, EvidenceRecord, EvidenceVerdict,
    ExecutionMode, ExecutionNode, FailureCategory, FailureRecord, GraphMutationKind,
    LifecyclePhase, NodeId, NodeKind, NodeState, RetryDelta, TransitionPermit, UnifiedGraph,
    VerifId,
};
use axis_runtime::{select_planning_mode, AxisStore, PlanningSignals, RuntimeEngine};
use chrono::Utc;
use proptest::prelude::*;
use std::collections::BTreeMap;
use tempfile::TempDir;

#[tokio::test]
async fn sqlite_state_and_prompt_survive_store_restart() {
    let dir = TempDir::new().unwrap();
    let config = AxisConfig::for_workspace(dir.path());
    let raw_prompt = "Implement auth timeout configuration.\nDo not modify billing.\n";

    let run_id = {
        let store = AxisStore::open(&config).await.unwrap();
        let engine = RuntimeEngine::new(config.clone(), store);
        let (run, prompt) = engine
            .start_run(
                raw_prompt,
                "cli-test",
                ExecutionMode::Implement,
                &PlanningSignals {
                    requirement_count: 2,
                    security_sensitive: true,
                    ..Default::default()
                },
            )
            .await
            .unwrap();
        assert_eq!(prompt.raw_text, raw_prompt);
        assert_eq!(prompt.sha256, sha256_str(raw_prompt));
        assert_eq!(run.planning_mode, axis_core::PlanningMode::Deep);

        engine
            .advance_phase(&run.id, LifecyclePhase::Analyze)
            .await
            .unwrap();
        engine
            .checkpoint(&run.id, None, Some("deadbeef".into()), "post-analyze")
            .await
            .unwrap();
        run.id
    };

    // Re-open fresh store from disk to verify persistence across restarts.
    let reopened = AxisStore::open(&config).await.unwrap();
    let loaded_run = reopened.get_run(&run_id).await.unwrap();
    let loaded_prompt = reopened.get_prompt(&run_id).await.unwrap();
    let checkpoints = reopened.list_checkpoints(&run_id).await.unwrap();

    assert_eq!(loaded_run.phase, LifecyclePhase::Analyze);
    assert_eq!(loaded_prompt.raw_text, raw_prompt);
    assert_eq!(checkpoints.len(), 1);
    assert_eq!(checkpoints[0].summary, "post-analyze");
}

#[tokio::test]
async fn completed_node_cannot_become_verified_without_evidence() {
    let dir = TempDir::new().unwrap();
    let config = AxisConfig::for_workspace(dir.path());
    let store = AxisStore::open(&config).await.unwrap();
    let engine = RuntimeEngine::new(config, store);
    let (run, _) = engine
        .start_run(
            "Fix parser",
            "inline",
            ExecutionMode::Implement,
            &PlanningSignals::default(),
        )
        .await
        .unwrap();

    let mut graph = engine
        .store
        .get_graph_snapshot(&run.id, None)
        .await
        .unwrap();
    let node_id = NodeId::new("NODE-TASK-1");
    graph.execution_nodes.insert(
        node_id.clone(),
        ExecutionNode {
            id: node_id.clone(),
            kind: NodeKind::Task,
            state: NodeState::Completed,
            title: "Patch parser".into(),
            description: "Update parser".into(),
            req_ids: vec![],
            context_ids: vec![],
            verification_ids: vec![],
            allowed_scope: vec!["src/".into()],
            forbidden_scope: vec![],
            retry_count: 0,
            max_retries: 3,
            assigned_agent: None,
        },
    );
    graph.version += 1;
    engine
        .store
        .save_graph_snapshot(&graph, Some(GraphMutationKind::AddPrerequisiteTask), "seed")
        .await
        .unwrap();

    let err = engine
        .transition_node(
            &run.id,
            &node_id,
            NodeState::Verified,
            &TransitionPermit::Scheduler,
            "attempt unverified promotion",
        )
        .await
        .expect_err("must block COMPLETED -> VERIFIED without fresh evidence");
    assert!(matches!(err, AxisError::VerificationGateFailed { .. }));

    let ok = engine
        .transition_node(
            &run.id,
            &node_id,
            NodeState::Verified,
            &TransitionPermit::VerifiedByEvidence {
                evidence_id: "EVID-1".into(),
            },
            "verified by unit tests",
        )
        .await
        .unwrap();
    assert_eq!(ok.state, NodeState::Verified);
}

#[tokio::test]
async fn failure_resolution_rejects_empty_retry_delta() {
    let store = AxisStore::open_in_memory().await.unwrap();
    let config = AxisConfig::for_workspace(".");
    let engine = RuntimeEngine::new(config, store);
    let (run, _) = engine
        .start_run(
            "Run test suite",
            "inline",
            ExecutionMode::Implement,
            &PlanningSignals::default(),
        )
        .await
        .unwrap();

    let failure = FailureRecord {
        fingerprint: "fp-1234".into(),
        run_id: run.id.clone(),
        node_id: NodeId::new("NODE-1"),
        attempt: 1,
        category: FailureCategory::TestFailure,
        action_summary: "cargo test".into(),
        error_message: "assertion failed".into(),
        recorded_at: Utc::now(),
        resolved: false,
        retry_delta: None,
    };
    engine.store.record_failure(&failure).await.unwrap();

    let empty_delta = RetryDelta {
        changed_diagnosis: None,
        changed_context: None,
        changed_strategy: Some("   ".into()),
        changed_parameters: None,
        changed_dependencies: None,
        changed_conditions: None,
    };
    let err = engine
        .store
        .resolve_failure_fingerprint(&run.id, "fp-1234", &empty_delta)
        .await
        .expect_err("empty delta must be rejected");
    assert!(matches!(err, AxisError::DuplicateRetryBlocked { .. }));

    let valid_delta = RetryDelta {
        changed_diagnosis: Some("Fixed missing edge case for empty input".into()),
        changed_context: None,
        changed_strategy: None,
        changed_parameters: None,
        changed_dependencies: None,
        changed_conditions: None,
    };
    engine
        .store
        .resolve_failure_fingerprint(&run.id, "fp-1234", &valid_delta)
        .await
        .unwrap();
    let failures = engine.store.list_failures(&run.id).await.unwrap();
    assert!(failures[0].resolved);
}

#[tokio::test]
async fn evidence_staleness_invalidates_prior_fresh_records() {
    let store = AxisStore::open_in_memory().await.unwrap();
    let config = AxisConfig::for_workspace(".");
    let engine = RuntimeEngine::new(config, store);
    let (run, _) = engine
        .start_run(
            "Verify staleness",
            "inline",
            ExecutionMode::Implement,
            &PlanningSignals::default(),
        )
        .await
        .unwrap();

    let ev = EvidenceRecord {
        id: "EVID-1".into(),
        run_id: run.id.clone(),
        graph_version: 0,
        node_id: Some(NodeId::new("NODE-1")),
        req_ids: vec![],
        verif_id: VerifId::new("VERIF-1"),
        validator_id: "cargo-test".into(),
        command_argv: vec!["cargo".into(), "test".into()],
        verdict: EvidenceVerdict::Pass,
        exit_code: Some(0),
        timed_out: false,
        duration_ms: 42,
        tree_snapshot_sha256: Some("abc".into()),
        file_hashes: BTreeMap::new(),
        output_excerpt: "ok".into(),
        failure_detail: None,
        recorded_at: Utc::now(),
        freshness: EvidenceFreshness::Fresh,
        prev_hash: None,
        record_hash: "hash-1".into(),
    };
    engine.store.append_evidence(&ev).await.unwrap();
    let invalidated = engine.store.mark_evidence_stale(&run.id).await.unwrap();
    assert_eq!(invalidated, 1);

    let after = engine.store.list_evidence(&run.id).await.unwrap();
    assert_eq!(after[0].freshness, EvidenceFreshness::Stale);

    let _unused: Option<UnifiedGraph> = None;
}

proptest! {
    #[test]
    fn planner_always_emits_non_empty_rationale(
        req_count in 0usize..20,
        ambig in 0usize..5,
        conflicts in 0usize..3,
        fanout in 0usize..20,
        sec in any::<bool>(),
        destr in any::<bool>(),
        failures in 0u32..5,
        read_only in any::<bool>(),
    ) {
        let decision = select_planning_mode(&PlanningSignals {
            requirement_count: req_count,
            ambiguity_count: ambig,
            conflict_count: conflicts,
            dependency_fanout: fanout,
            security_sensitive: sec,
            destructive_risk: destr,
            repeated_failures: failures,
            read_only,
            ..Default::default()
        });
        prop_assert!(!decision.rationale.is_empty());
        prop_assert!(!decision.reason_codes.is_empty());
    }
}

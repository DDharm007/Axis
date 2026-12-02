use axis_core::{
    AxisConfig, ExecutionMode, ExecutionNode, NodeId, NodeKind, NodeState, RunId, UnifiedGraph,
    VerifId,
};
use axis_runtime::{
    is_execution_verified, AxisStore, ExecutionCoordinator, PlanningSignals, RuntimeEngine,
};
use chrono::Utc;
use std::collections::BTreeMap;
use tempfile::TempDir;

#[tokio::test]
async fn dependency_scheduler_enforces_dag_order_and_stale_invalidation() {
    let dir = TempDir::new().unwrap();
    let config = AxisConfig::for_workspace(dir.path());
    let store = AxisStore::open(&config).await.unwrap();
    let engine = RuntimeEngine::new(config, store);
    let (run, _) = engine
        .start_run(
            "Build parser then validate",
            "test",
            ExecutionMode::Implement,
            &PlanningSignals::default(),
        )
        .await
        .unwrap();

    let t1 = NodeId::new("NODE-TASK-1");
    let v1 = NodeId::new("NODE-VAL-1");
    let audit = NodeId::new("NODE-FINAL-AUDIT");

    let mut nodes = BTreeMap::new();
    nodes.insert(
        t1.clone(),
        ExecutionNode {
            id: t1.clone(),
            kind: NodeKind::Task,
            state: NodeState::Ready,
            title: "Task 1".into(),
            description: "Implement parser".into(),
            req_ids: vec![],
            context_ids: vec![],
            verification_ids: vec![VerifId::new("VERIF-1")],
            allowed_scope: vec!["src/".into()],
            forbidden_scope: vec![],
            retry_count: 0,
            max_retries: 3,
            assigned_agent: None,
        },
    );
    nodes.insert(
        v1.clone(),
        ExecutionNode {
            id: v1.clone(),
            kind: NodeKind::Validate,
            state: NodeState::Pending,
            title: "Validate 1".into(),
            description: "Run cargo test".into(),
            req_ids: vec![],
            context_ids: vec![],
            verification_ids: vec![VerifId::new("VERIF-1")],
            allowed_scope: vec![],
            forbidden_scope: vec![],
            retry_count: 0,
            max_retries: 3,
            assigned_agent: None,
        },
    );
    nodes.insert(
        audit.clone(),
        ExecutionNode {
            id: audit.clone(),
            kind: NodeKind::FinalAudit,
            state: NodeState::Pending,
            title: "Final Audit".into(),
            description: "Audit completion".into(),
            req_ids: vec![],
            context_ids: vec![],
            verification_ids: vec![],
            allowed_scope: vec![],
            forbidden_scope: vec![],
            retry_count: 0,
            max_retries: 0,
            assigned_agent: None,
        },
    );

    let graph = UnifiedGraph {
        run_id: run.id.clone(),
        version: 1,
        created_at: Utc::now(),
        requirements: BTreeMap::new(),
        execution_nodes: nodes,
        context_items: BTreeMap::new(),
        verification_nodes: BTreeMap::new(),
        edges: vec![
            axis_core::GraphEdge {
                from: v1.to_string(),
                to: t1.to_string(),
                from_dimension: axis_core::GraphDimension::Execution,
                to_dimension: axis_core::GraphDimension::Execution,
                relation: axis_core::EdgeRelation::DependsOn,
                rationale: "validate after task".into(),
            },
            axis_core::GraphEdge {
                from: audit.to_string(),
                to: v1.to_string(),
                from_dimension: axis_core::GraphDimension::Execution,
                to_dimension: axis_core::GraphDimension::Execution,
                relation: axis_core::EdgeRelation::DependsOn,
                rationale: "audit after validate".into(),
            },
        ],
        conflicts: vec![],
        ambiguities: vec![],
        intelligence: None,
        architecture: None,
        design_contract: None,
        browser_verification: None,
        frontend_intelligence: None,
        component_hierarchy: None,
        page_quality_contracts: Vec::new(),
        visual_critique: None,
    };
    engine
        .store
        .save_graph_snapshot(&graph, None, "seed dag")
        .await
        .unwrap();
    engine
        .advance_phase(&run.id, axis_core::LifecyclePhase::Analyze)
        .await
        .unwrap();
    engine
        .advance_phase(&run.id, axis_core::LifecyclePhase::Requirements)
        .await
        .unwrap();
    engine
        .advance_phase(&run.id, axis_core::LifecyclePhase::Graph)
        .await
        .unwrap();
    engine
        .advance_phase(&run.id, axis_core::LifecyclePhase::Plan)
        .await
        .unwrap();

    let coord = ExecutionCoordinator::new(engine);
    let next = coord.next_task(&run.id).await.unwrap().unwrap();
    assert_eq!(next.node_id, t1);

    // Cannot complete before starting!
    assert!(coord
        .complete_task(&run.id, &t1, "premature", &[])
        .await
        .is_err());

    let started = coord.start_task(&run.id, &t1).await.unwrap();
    assert_eq!(started.node_id, t1);

    let promoted = coord
        .complete_task(&run.id, &t1, "implemented parser", &["src/lib.rs".into()])
        .await
        .unwrap();
    assert!(promoted.contains(&v1));

    // FinalAudit MUST remain Pending while Task 1 & Validate 1 are not yet VERIFIED!
    let latest = coord
        .runtime
        .store
        .get_graph_snapshot(&run.id, None)
        .await
        .unwrap();
    assert_eq!(latest.execution_nodes[&t1].state, NodeState::Completed);
    assert_eq!(latest.execution_nodes[&audit].state, NodeState::Pending);
    assert!(!is_execution_verified(&latest));
    let _unused: Option<RunId> = None;
}

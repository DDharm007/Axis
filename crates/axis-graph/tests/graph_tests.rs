use axis_core::{
    AxisError, EdgeRelation, EvidenceFreshness, ExecutionMode, GraphDimension, GraphEdge,
    GraphMutationKind, NodeId, NodeState, PlanningDecision, PlanningMode, RunId, TransitionPermit,
};
use axis_graph::{
    apply_graph_mutation, compile_unified_graph, render_ascii, render_mermaid, validate_graph,
    CompileInput, GraphMutationRequest,
};
use axis_repo::inspect_repository;
use axis_requirements::analyze_prompt;
use tempfile::TempDir;

fn sample_decision() -> PlanningDecision {
    PlanningDecision {
        mode: PlanningMode::Compact,
        context_depth: "dependency".into(),
        verification_depth: "impact".into(),
        reason_codes: vec!["multi-requirement".into()],
        rationale: "test compact plan".into(),
    }
}

#[test]
fn compiles_validates_and_evolves_five_dimension_graph() {
    let dir = TempDir::new().unwrap();
    std::fs::create_dir_all(dir.path().join("src")).unwrap();
    std::fs::write(
        dir.path().join("Cargo.toml"),
        "[package]\nname=\"demo\"\nversion=\"0.1.0\"\n",
    )
    .unwrap();
    std::fs::write(
        dir.path().join("src/lib.rs"),
        "pub fn parse_cfg() -> bool { true }\n",
    )
    .unwrap();

    let repo_profile = inspect_repository(dir.path()).unwrap();
    let analysis = analyze_prompt(
        RunId::new("RUN-G1"),
        "Update `parse_cfg` in `src/lib.rs` to handle empty configs.\nAdd regression test for `src/lib.rs`.\nDo not modify `Cargo.toml`.",
        "test",
    )
    .unwrap();
    let decision = sample_decision();

    let mut graph = compile_unified_graph(CompileInput {
        run_id: RunId::new("RUN-G1"),
        analysis: &analysis,
        repo_profile: &repo_profile,
        planning: &decision,
        mode: ExecutionMode::Implement,
        allowed_scope: vec!["src/".into()],
        forbidden_scope: vec![],
        max_retries: 3,
    })
    .unwrap();

    let report = validate_graph(&graph).unwrap();
    assert!(report.valid);
    assert!(report.unmapped_requirements.is_empty());
    assert!(!graph.context_items.is_empty());
    assert!(!graph.verification_nodes.is_empty());

    // Simulate a task reaching VERIFIED with fresh evidence, then dynamically mutate an upstream task.
    let task_id = graph
        .execution_nodes
        .values()
        .find(|n| n.id.as_str().starts_with("NODE-TASK-"))
        .unwrap()
        .id
        .clone();
    let final_id = NodeId::new("NODE-FINAL-AUDIT");
    for vid in graph.verification_nodes.keys().cloned().collect::<Vec<_>>() {
        let v = graph.verification_nodes.get_mut(&vid).unwrap();
        v.freshness = EvidenceFreshness::Fresh;
        v.latest_evidence_id = Some("EVID-1".into());
    }
    graph.execution_nodes.get_mut(&final_id).unwrap().state = NodeState::Completed;
    graph.execution_nodes.get_mut(&final_id).unwrap().state = NodeState::Verified;

    let version_rec = apply_graph_mutation(
        &mut graph,
        &GraphMutationRequest {
            kind: GraphMutationKind::AddPrerequisiteTask,
            target_node: Some(task_id.clone()),
            title: "Install missing parser helper".into(),
            reason: "Missing helper discovered during runtime compile".into(),
            new_scope: vec!["src/helper.rs".into()],
            affected_requirements: vec![],
            validator_command: vec![],
        },
    )
    .unwrap();

    assert_eq!(version_rec.version, 2);
    // Downstream VERIFIED final audit must be demoted and fresh evidence marked stale!
    assert_eq!(
        graph.execution_nodes.get(&final_id).unwrap().state,
        NodeState::Completed
    );
    assert!(graph
        .verification_nodes
        .values()
        .all(|v| v.freshness == EvidenceFreshness::Stale));

    let ascii = render_ascii(&graph).unwrap();
    assert!(ascii.contains("NODE-DYN-001"));
    let mermaid = render_mermaid(&graph);
    assert!(mermaid.contains("flowchart TD"));
}

#[test]
fn rejects_cycle_and_unverified_state_invariant() {
    let dir = TempDir::new().unwrap();
    std::fs::write(dir.path().join("main.py"), "def run(): pass\n").unwrap();
    let repo_profile = inspect_repository(dir.path()).unwrap();
    let analysis = analyze_prompt(RunId::new("RUN-G2"), "Fix `main.py` crash.", "test").unwrap();
    let decision = sample_decision();

    let mut graph = compile_unified_graph(CompileInput {
        run_id: RunId::new("RUN-G2"),
        analysis: &analysis,
        repo_profile: &repo_profile,
        planning: &decision,
        mode: ExecutionMode::Implement,
        allowed_scope: vec![],
        forbidden_scope: vec![],
        max_retries: 2,
    })
    .unwrap();

    // Introduce a cycle between NODE-CHK-START and NODE-FINAL-AUDIT.
    graph.edges.push(GraphEdge {
        from: "NODE-CHK-START".into(),
        to: "NODE-FINAL-AUDIT".into(),
        from_dimension: GraphDimension::Execution,
        to_dimension: GraphDimension::Execution,
        relation: EdgeRelation::DependsOn,
        rationale: "deliberate cycle".into(),
    });
    let err = validate_graph(&graph).expect_err("must detect cycle");
    assert!(matches!(err, AxisError::CycleDetected(_)));

    // Remove cycle and set a node VERIFIED without evidence -> must fail.
    graph.edges.pop();
    let node_id = NodeId::new("NODE-CHK-START");
    let st = graph
        .execution_nodes
        .get_mut(&node_id)
        .unwrap()
        .state
        .transition(
            NodeState::Running,
            "NODE-CHK-START",
            &TransitionPermit::Scheduler,
        )
        .unwrap()
        .transition(
            NodeState::Completed,
            "NODE-CHK-START",
            &TransitionPermit::Scheduler,
        )
        .unwrap();
    graph.execution_nodes.get_mut(&node_id).unwrap().state = st;
    graph.execution_nodes.get_mut(&node_id).unwrap().state = NodeState::Verified;

    let err2 = validate_graph(&graph).expect_err("must reject VERIFIED without fresh evidence");
    assert!(matches!(err2, AxisError::VerificationGateFailed { .. }));
}

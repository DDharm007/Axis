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

#[test]
fn synthesizes_v2_architecture_design_contract_and_adapts_by_domain() {
    use axis_core::{RequirementOrigin, VerifId};

    let dir = TempDir::new().unwrap();
    std::fs::write(
        dir.path().join("package.json"),
        r#"{"name":"orbit","scripts":{"build":"vite build"}}"#,
    )
    .unwrap();
    std::fs::create_dir_all(dir.path().join("src")).unwrap();
    std::fs::write(dir.path().join("src/main.tsx"), "").unwrap();

    let repo_profile = inspect_repository(dir.path()).unwrap();
    let orbit_prompt = "Build ORBIT, a polished SaaS engineering operations platform using React, TypeScript, and Vite, with a command center, workspaces, projects, Kanban boards, task table, roadmap, team workload, analytics, global search, and settings, tested in a real browser.";
    let analysis = analyze_prompt(RunId::new("RUN-V2-UI"), orbit_prompt, "test").unwrap();
    let graph = compile_unified_graph(CompileInput {
        run_id: RunId::new("RUN-V2-UI"),
        analysis: &analysis,
        repo_profile: &repo_profile,
        planning: &sample_decision(),
        mode: ExecutionMode::Implement,
        allowed_scope: vec!["src/".into()],
        forbidden_scope: vec![],
        max_retries: 3,
    })
    .unwrap();

    let arch = graph
        .architecture
        .as_ref()
        .expect("architecture synthesized");
    let design = graph
        .design_contract
        .as_ref()
        .expect("design contract synthesized");
    let intel = graph
        .intelligence
        .as_ref()
        .expect("intelligence synthesized");

    assert!(
        design.pages.len() >= 8,
        "expected >= 8 pages for ORBIT, got {}",
        design.pages.len()
    );
    assert!(arch.routes.iter().any(|r| r.path == "/board"));
    assert!(arch.routes.iter().any(|r| r.path == "/roadmap"));
    assert!(arch.routes.iter().any(|r| r.path == "/analytics"));
    assert!(!design.inferred_decisions.is_empty());
    assert!(intel
        .classifications
        .values()
        .any(|c| c.origin == RequirementOrigin::Explicit));
    assert!(graph
        .verification_nodes
        .contains_key(&VerifId::new("VERIF-BROWSER")));
    assert!(graph
        .verification_nodes
        .contains_key(&VerifId::new("VERIF-VISUAL")));

    // Non-UI Rust CLI domain adapts without generating fake web pages or browser gates.
    let cli_dir = TempDir::new().unwrap();
    std::fs::write(
        cli_dir.path().join("Cargo.toml"),
        "[package]\nname=\"cli\"\nversion=\"0.1.0\"\n",
    )
    .unwrap();
    let cli_repo = inspect_repository(cli_dir.path()).unwrap();
    let cli_analysis = analyze_prompt(
        RunId::new("RUN-V2-CLI"),
        "Add JSON output flag to `inspect` CLI subcommand.",
        "test",
    )
    .unwrap();
    let cli_graph = compile_unified_graph(CompileInput {
        run_id: RunId::new("RUN-V2-CLI"),
        analysis: &cli_analysis,
        repo_profile: &cli_repo,
        planning: &sample_decision(),
        mode: ExecutionMode::Implement,
        allowed_scope: vec![],
        forbidden_scope: vec![],
        max_retries: 2,
    })
    .unwrap();
    assert!(cli_graph.design_contract.as_ref().unwrap().pages.is_empty());
    assert!(!cli_graph
        .verification_nodes
        .contains_key(&VerifId::new("VERIF-BROWSER")));
    assert_eq!(
        cli_graph.frontend_intelligence.as_ref().unwrap().category,
        axis_core::FrontendCategory::NonUiSystem
    );
    assert!(!cli_graph
        .execution_nodes
        .contains_key(&NodeId::new("NODE-DESIGN-TOKENS")));
}

#[test]
fn v2_1_synthesizes_layered_frontend_graph_and_page_quality_contracts() {
    let dir = TempDir::new().unwrap();
    std::fs::create_dir_all(dir.path().join("src")).unwrap();
    std::fs::write(
        dir.path().join("package.json"),
        r#"{"name":"orbit","dependencies":{"react":"18.3.0","vite":"5.0.0"}}"#,
    )
    .unwrap();
    let repo = inspect_repository(dir.path()).unwrap();

    let ops_analysis = analyze_prompt(
        RunId::new("RUN-V21-OPS"),
        "Build a modern responsive engineering project management web application with Command Center, Projects, Kanban board, Task table, Roadmap, Team workload, Analytics, and Settings.",
        "test",
    )
    .unwrap();
    let ops_graph = compile_unified_graph(CompileInput {
        run_id: RunId::new("RUN-V21-OPS"),
        analysis: &ops_analysis,
        repo_profile: &repo,
        planning: &sample_decision(),
        mode: ExecutionMode::Implement,
        allowed_scope: vec!["src/".into()],
        forbidden_scope: vec![],
        max_retries: 3,
    })
    .unwrap();

    assert_eq!(
        ops_graph.frontend_intelligence.as_ref().unwrap().category,
        axis_core::FrontendCategory::EngineeringOps
    );
    assert!(ops_graph.component_hierarchy.is_some());
    assert!(!ops_graph.page_quality_contracts.is_empty());
    assert!(ops_graph
        .execution_nodes
        .contains_key(&NodeId::new("NODE-DESIGN-TOKENS")));
    assert!(ops_graph
        .execution_nodes
        .contains_key(&NodeId::new("NODE-COMP-SHELL")));
    assert!(ops_graph
        .execution_nodes
        .contains_key(&NodeId::new("NODE-COMP-CHARTS")));
    assert!(ops_graph
        .execution_nodes
        .contains_key(&NodeId::new("NODE-CRITIQUE-VISUAL")));
    for p in &ops_graph.page_quality_contracts {
        assert!(!p.primary_action.is_empty());
        assert!(p.implementation_node_id.is_some());
        assert_eq!(
            p.verification_node_id,
            Some(NodeId::new("NODE-CRITIQUE-VISUAL"))
        );
    }
    let report = validate_graph(&ops_graph).unwrap();
    assert!(report.valid);
    let pos = |id: &str| {
        report
            .topological_order
            .iter()
            .position(|n| n.as_str() == id)
            .unwrap()
    };
    assert!(pos("NODE-DESIGN-TOKENS") < pos("NODE-COMP-SHELL"));
    assert!(pos("NODE-DESIGN-TOKENS") < pos("NODE-COMP-PRIMITIVES"));
    assert!(pos("NODE-COMP-PRIMITIVES") < pos("NODE-COMP-CHARTS"));
    assert!(pos("NODE-COMP-CHARTS") < pos("NODE-CRITIQUE-VISUAL"));
    assert!(pos("NODE-CRITIQUE-VISUAL") < pos("NODE-FINAL-AUDIT"));

    // Different product domain (Analytics BI) produces distinct FrontendCategory.
    let bi_analysis = analyze_prompt(
        RunId::new("RUN-V21-BI"),
        "Build a React web application for customer cohort analytics, retention funnels, and revenue telemetry.",
        "test",
    )
    .unwrap();
    let bi_graph = compile_unified_graph(CompileInput {
        run_id: RunId::new("RUN-V21-BI"),
        analysis: &bi_analysis,
        repo_profile: &repo,
        planning: &sample_decision(),
        mode: ExecutionMode::Implement,
        allowed_scope: vec!["src/".into()],
        forbidden_scope: vec![],
        max_retries: 2,
    })
    .unwrap();
    assert_eq!(
        bi_graph.frontend_intelligence.as_ref().unwrap().category,
        axis_core::FrontendCategory::AnalyticsBi
    );
}

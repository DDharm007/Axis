use axis_core::{
    sha256_str, EvidenceFreshness, ExecutionNode, ExtractionKind, NodeId, NodeKind, NodeState,
    ReqId, RequirementCategory, RequirementPriority, RunId, UnifiedGraph, VerifId,
    VerificationMethod, VerificationNode,
};
use axis_requirements::{analyze_prompt, build_coverage_report, verify_zero_silent_drops};
use chrono::Utc;
use proptest::prelude::*;
use std::collections::BTreeMap;

#[test]
fn preserves_verbatim_prompt_and_classifies_all_clauses() {
    let raw = r#"# Feature Request
Implement cursor pagination in `src/api/posts.rs`.
Do not modify `src/billing/charge.rs`.
Prefer keeping offset helper for backwards compatibility.
Verify with integration tests passing on empty cursor and invalid cursor.
Release under MIT License."#;

    let analysis = analyze_prompt(RunId::new("RUN-1"), raw, "test").unwrap();
    assert_eq!(analysis.prompt.raw_text, raw);
    assert_eq!(analysis.prompt.sha256, sha256_str(raw));
    assert!(analysis.silent_drop_check_passed);
    assert!(analysis.uncovered_spans.is_empty());

    assert!(analysis
        .requirements
        .iter()
        .any(|r| r.category == RequirementCategory::Functional
            && r.text.contains("cursor pagination")));
    assert!(analysis
        .requirements
        .iter()
        .any(|r| r.category == RequirementCategory::Prohibition
            && r.priority == RequirementPriority::Must
            && r.text.contains("src/billing/charge.rs")));
    assert!(analysis
        .requirements
        .iter()
        .any(|r| r.priority == RequirementPriority::Preference));
    assert!(analysis
        .requirements
        .iter()
        .any(|r| r.category == RequirementCategory::AcceptanceCriterion));
    assert!(analysis
        .requirements
        .iter()
        .any(|r| r.category == RequirementCategory::Delivery));

    // Check every requirement points back to a valid substring in the prompt.
    for req in &analysis.requirements {
        if req.extraction == ExtractionKind::Explicit {
            let slice = &raw[req.source_span.start_byte..req.source_span.end_byte];
            assert!(!slice.is_empty());
        }
    }
}

#[test]
fn detects_contradictions_and_ambiguities() {
    let raw = r#"Run in strictly read-only mode and do not modify any file.
Modify `src/parser.rs` to handle empty arrays appropriately.
Fix it."#;

    let analysis = analyze_prompt(RunId::new("RUN-2"), raw, "test").unwrap();
    assert!(
        !analysis.conflicts.is_empty(),
        "must flag read-only vs modify conflict"
    );
    assert!(
        analysis.ambiguities.len() >= 2,
        "must flag 'appropriately' and underspecified 'Fix it.'"
    );
}

#[test]
fn detects_direct_and_implicit_dependencies() {
    let raw = r#"Create `crates/auth/token.rs` with JWT validation.
Then integrate `crates/auth/token.rs` into the login handler.
Ensure tests pass for `crates/auth/token.rs`."#;

    let analysis = analyze_prompt(RunId::new("RUN-3"), raw, "test").unwrap();
    let req2 = &analysis.requirements[1];
    assert!(req2.depends_on.contains(&ReqId::new("REQ-001")));
    let req3 = &analysis.requirements[2];
    assert!(req3.depends_on.contains(&ReqId::new("REQ-001")));
}

#[test]
fn coverage_report_tracks_unmapped_implemented_and_verified() {
    let analysis = analyze_prompt(
        RunId::new("RUN-4"),
        "Implement feature A.\nImplement feature B.",
        "test",
    )
    .unwrap();
    let mut graph = UnifiedGraph {
        run_id: RunId::new("RUN-4"),
        version: 1,
        created_at: Utc::now(),
        requirements: BTreeMap::new(),
        execution_nodes: BTreeMap::new(),
        context_items: BTreeMap::new(),
        verification_nodes: BTreeMap::new(),
        edges: Vec::new(),
        conflicts: analysis.conflicts.clone(),
        ambiguities: analysis.ambiguities.clone(),
        intelligence: None,
        architecture: None,
        design_contract: None,
        browser_verification: None,
    };
    for mut req in analysis.requirements.clone() {
        if req.id == ReqId::new("REQ-001") {
            let nid = NodeId::new("NODE-1");
            let vid = VerifId::new("VERIF-1");
            req.mapped_execution_nodes.push(nid.clone());
            req.mapped_verification_nodes.push(vid.clone());
            graph.execution_nodes.insert(
                nid.clone(),
                ExecutionNode {
                    id: nid.clone(),
                    kind: NodeKind::Task,
                    state: NodeState::Completed,
                    title: "Task 1".into(),
                    description: "".into(),
                    req_ids: vec![req.id.clone()],
                    context_ids: vec![],
                    verification_ids: vec![vid.clone()],
                    allowed_scope: vec![],
                    forbidden_scope: vec![],
                    retry_count: 0,
                    max_retries: 3,
                    assigned_agent: None,
                },
            );
            graph.verification_nodes.insert(
                vid.clone(),
                VerificationNode {
                    id: vid,
                    title: "Test 1".into(),
                    method: VerificationMethod::UnitTest,
                    command_argv: vec!["cargo".into(), "test".into()],
                    required: true,
                    req_ids: vec![req.id.clone()],
                    execution_node_ids: vec![nid],
                    latest_evidence_id: None,
                    freshness: EvidenceFreshness::Missing,
                },
            );
        }
        graph.requirements.insert(req.id.clone(), req);
    }

    verify_zero_silent_drops(&analysis.requirements, &graph).unwrap();
    let cov = build_coverage_report(&graph);
    assert_eq!(cov.mapped_requirements, 1);
    assert_eq!(cov.implemented_requirements, 1);
    // Completed != Verified!
    assert_eq!(cov.verified_requirements, 0);
    assert!(cov.unmapped_requirements.contains(&ReqId::new("REQ-002")));

    // Dropping a requirement must fail zero-silent-drop audit.
    graph.requirements.remove(&ReqId::new("REQ-002"));
    assert!(verify_zero_silent_drops(&analysis.requirements, &graph).is_err());
}

#[test]
fn bold_numbered_headings_do_not_split_on_ordinal_dot() {
    let raw = r#"**1. Dashboard**
- Show total projects and overdue tasks.

**2. Persistence**
- Use an appropriate local storage mechanism."#;

    let analysis = analyze_prompt(RunId::new("RUN-BOLD"), raw, "test").unwrap();
    assert!(analysis.silent_drop_check_passed);
    assert!(
        !analysis
            .requirements
            .iter()
            .any(|r| r.text == "**1." || r.text == "Dashboard**"),
        "bold ordinal heading must not split into bogus fragments: {:?}",
        analysis
            .requirements
            .iter()
            .map(|r| &r.text)
            .collect::<Vec<_>>()
    );
    assert!(
        analysis
            .requirements
            .iter()
            .any(|r| r.text.contains("Show total projects and overdue tasks.")),
        "bullet requirement under bold heading must remain intact"
    );
}

proptest! {
    #[test]
    fn non_empty_lines_never_silently_dropped(lines in prop::collection::vec("[a-zA-Z0-9 _./-]{5,40}", 1..8)) {
        let prompt = lines.join(".\n") + ".";
        let analysis = analyze_prompt(RunId::new("RUN-PROP"), &prompt, "prop").unwrap();
        prop_assert!(analysis.silent_drop_check_passed);
        prop_assert_eq!(analysis.prompt.raw_text, prompt);
        prop_assert!(!analysis.requirements.is_empty());
    }
}

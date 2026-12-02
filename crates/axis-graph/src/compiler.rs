use crate::architecture::synthesize_architecture_and_design;
use crate::validator::validate_graph;
use axis_core::{
    EdgeRelation, ExecutionMode, ExecutionNode, GraphDimension, GraphEdge, NodeId, NodeKind,
    NodeState, PlanningDecision, ReqId, Requirement, RequirementCategory, Result, RunId,
    UnifiedGraph, VerifId, VerificationMethod, VerificationNode,
};
use axis_repo::{build_context_graph, RepositoryProfile};
use axis_requirements::{analyze_prompt_intelligence, verify_zero_silent_drops, PromptAnalysis};
use chrono::Utc;
use std::collections::{BTreeMap, BTreeSet};

pub struct CompileInput<'a> {
    pub run_id: RunId,
    pub analysis: &'a PromptAnalysis,
    pub repo_profile: &'a RepositoryProfile,
    pub planning: &'a PlanningDecision,
    pub mode: ExecutionMode,
    pub allowed_scope: Vec<String>,
    pub forbidden_scope: Vec<String>,
    pub max_retries: u32,
}

/// Compile a validated five-dimension `UnifiedGraph` from prompt analysis and repository context.
pub fn compile_unified_graph(input: CompileInput<'_>) -> Result<UnifiedGraph> {
    let mut requirements: BTreeMap<ReqId, Requirement> = input
        .analysis
        .requirements
        .iter()
        .cloned()
        .map(|r| (r.id.clone(), r))
        .collect();

    let (context_list, mut edges) =
        build_context_graph(input.repo_profile, &input.analysis.requirements, 6);
    let context_items = context_list
        .into_iter()
        .map(|c| (c.id.clone(), c))
        .collect::<BTreeMap<_, _>>();

    // Requirement-to-requirement dependencies & conflicts.
    for req in requirements.values() {
        for dep in &req.depends_on {
            if requirements.contains_key(dep) {
                edges.push(GraphEdge {
                    from: req.id.to_string(),
                    to: dep.to_string(),
                    from_dimension: GraphDimension::Requirement,
                    to_dimension: GraphDimension::Requirement,
                    relation: EdgeRelation::DependsOn,
                    rationale: format!("Requirement {} depends on {}", req.id, dep),
                });
            }
        }
    }
    for conflict in &input.analysis.conflicts {
        edges.push(GraphEdge {
            from: conflict.left_req.to_string(),
            to: conflict.right_req.to_string(),
            from_dimension: GraphDimension::Requirement,
            to_dimension: GraphDimension::Requirement,
            relation: EdgeRelation::ConflictsWith,
            rationale: conflict.reason.clone(),
        });
    }

    // Derive forbidden scope tokens from prohibition requirements referencing paths.
    let mut derived_forbidden = input.forbidden_scope.clone();
    for req in requirements.values() {
        if req.category == RequirementCategory::Prohibition {
            for tok in extract_path_hints(&req.text) {
                if !derived_forbidden.contains(&tok) {
                    derived_forbidden.push(tok);
                }
            }
        }
    }

    // Build Verification Graph nodes from discovered repository test/build validators + requirement criteria.
    let mut verification_nodes: BTreeMap<VerifId, VerificationNode> = BTreeMap::new();
    let mut verif_counter = 1usize;

    for cmd in &input.repo_profile.build_info.test_commands {
        let vid = VerifId::new(format!("VERIF-{verif_counter:03}"));
        verif_counter += 1;
        verification_nodes.insert(
            vid.clone(),
            VerificationNode {
                id: vid,
                title: format!("Project test suite: {}", cmd.join(" ")),
                method: VerificationMethod::UnitTest,
                command_argv: cmd.clone(),
                required: true,
                req_ids: Vec::new(),
                execution_node_ids: Vec::new(),
                latest_evidence_id: None,
                freshness: axis_core::EvidenceFreshness::Missing,
            },
        );
    }
    for cmd in &input.repo_profile.build_info.build_commands {
        let vid = VerifId::new(format!("VERIF-{verif_counter:03}"));
        verif_counter += 1;
        verification_nodes.insert(
            vid.clone(),
            VerificationNode {
                id: vid,
                title: format!("Compiler/build check: {}", cmd.join(" ")),
                method: VerificationMethod::CompilerCheck,
                command_argv: cmd.clone(),
                required: true,
                req_ids: Vec::new(),
                execution_node_ids: Vec::new(),
                latest_evidence_id: None,
                freshness: axis_core::EvidenceFreshness::Missing,
            },
        );
    }
    if verification_nodes.is_empty() {
        let vid = VerifId::new(format!("VERIF-{verif_counter:03}"));
        verification_nodes.insert(
            vid.clone(),
            VerificationNode {
                id: vid,
                title: "Structural invariant & coverage verification".into(),
                method: VerificationMethod::StructuralInvariant,
                command_argv: Vec::new(),
                required: true,
                req_ids: Vec::new(),
                execution_node_ids: Vec::new(),
                latest_evidence_id: None,
                freshness: axis_core::EvidenceFreshness::Missing,
            },
        );
    }

    let primary_verif_ids: Vec<VerifId> = verification_nodes.keys().cloned().collect();

    // Build Execution Graph skeleton using distinct node kinds.
    let mut execution_nodes: BTreeMap<NodeId, ExecutionNode> = BTreeMap::new();

    let chk_start = NodeId::new("NODE-CHK-START");
    execution_nodes.insert(
        chk_start.clone(),
        ExecutionNode {
            id: chk_start.clone(),
            kind: NodeKind::Checkpoint,
            state: NodeState::Ready,
            title: "Ground repository & checkpoint starting tree".into(),
            description:
                "Capture starting tree snapshot, instructions, and relevant targets before editing."
                    .into(),
            req_ids: Vec::new(),
            context_ids: context_items.keys().take(8).cloned().collect(),
            verification_ids: Vec::new(),
            allowed_scope: Vec::new(),
            forbidden_scope: derived_forbidden.clone(),
            retry_count: 0,
            max_retries: input.max_retries,
            assigned_agent: None,
        },
    );

    let decision_node = NodeId::new("NODE-PLAN-DECISION");
    execution_nodes.insert(
        decision_node.clone(),
        ExecutionNode {
            id: decision_node.clone(),
            kind: NodeKind::Decision,
            state: NodeState::Pending,
            title: format!("Adaptive planning gate ({})", input.planning.mode),
            description: input.planning.rationale.clone(),
            req_ids: Vec::new(),
            context_ids: Vec::new(),
            verification_ids: Vec::new(),
            allowed_scope: Vec::new(),
            forbidden_scope: derived_forbidden.clone(),
            retry_count: 0,
            max_retries: input.max_retries,
            assigned_agent: None,
        },
    );
    add_exec_dep(
        &mut edges,
        &decision_node,
        &chk_start,
        "Grounding precedes planning decision",
    );

    let mut gate_anchor = decision_node.clone();

    if !input.analysis.conflicts.is_empty()
        || !input.analysis.ambiguities.is_empty()
        || input.mode == ExecutionMode::Migration
    {
        let approval = NodeId::new("NODE-HUMAN-APPROVAL");
        execution_nodes.insert(
            approval.clone(),
            ExecutionNode {
                id: approval.clone(),
                kind: NodeKind::HumanApproval,
                state: NodeState::Blocked,
                title: "Resolve flagged ambiguities, conflicts, or high-risk migration gate".into(),
                description: format!(
                    "conflicts={}, ambiguities={}, mode={:?}",
                    input.analysis.conflicts.len(),
                    input.analysis.ambiguities.len(),
                    input.mode
                ),
                req_ids: input
                    .analysis
                    .ambiguities
                    .iter()
                    .map(|a| a.req_id.clone())
                    .collect(),
                context_ids: Vec::new(),
                verification_ids: Vec::new(),
                allowed_scope: Vec::new(),
                forbidden_scope: derived_forbidden.clone(),
                retry_count: 0,
                max_retries: 0,
                assigned_agent: None,
            },
        );
        add_exec_dep(
            &mut edges,
            &approval,
            &gate_anchor,
            "Clarification / approval follows planning decision",
        );
        gate_anchor = approval;
    }

    let cond_scope = NodeId::new("NODE-COND-SCOPE");
    execution_nodes.insert(
        cond_scope.clone(),
        ExecutionNode {
            id: cond_scope.clone(),
            kind: NodeKind::Condition,
            state: NodeState::Pending,
            title: "Verify scope boundaries and prohibition constraints".into(),
            description: format!(
                "allowed_scope={:?}, forbidden_scope={:?}",
                input.allowed_scope, derived_forbidden
            ),
            req_ids: requirements
                .values()
                .filter(|r| {
                    matches!(
                        r.category,
                        RequirementCategory::Constraint | RequirementCategory::Prohibition
                    )
                })
                .map(|r| r.id.clone())
                .collect(),
            context_ids: Vec::new(),
            verification_ids: primary_verif_ids.clone(),
            allowed_scope: input.allowed_scope.clone(),
            forbidden_scope: derived_forbidden.clone(),
            retry_count: 0,
            max_retries: input.max_retries,
            assigned_agent: None,
        },
    );
    add_exec_dep(
        &mut edges,
        &cond_scope,
        &gate_anchor,
        "Scope guard follows planning/approval",
    );

    // Map each requirement to an operational Task / Validate node so zero requirements remain unmapped.
    let mut task_nodes_by_req: BTreeMap<ReqId, NodeId> = BTreeMap::new();
    let mut task_counter = 1usize;

    let independent_tasks: Vec<ReqId> = requirements
        .values()
        .filter(|r| {
            r.depends_on.is_empty()
                && !matches!(
                    r.category,
                    RequirementCategory::AcceptanceCriterion
                        | RequirementCategory::Constraint
                        | RequirementCategory::Prohibition
                )
        })
        .map(|r| r.id.clone())
        .collect();

    let fork_anchor = if independent_tasks.len() >= 2 {
        let parallel = NodeId::new("NODE-PARALLEL-FANOUT");
        execution_nodes.insert(
            parallel.clone(),
            ExecutionNode {
                id: parallel.clone(),
                kind: NodeKind::Parallel,
                state: NodeState::Pending,
                title: "Dispatch independent implementation tracks".into(),
                description: format!("{} independent requirements", independent_tasks.len()),
                req_ids: Vec::new(),
                context_ids: Vec::new(),
                verification_ids: Vec::new(),
                allowed_scope: Vec::new(),
                forbidden_scope: derived_forbidden.clone(),
                retry_count: 0,
                max_retries: 0,
                assigned_agent: None,
            },
        );
        add_exec_dep(
            &mut edges,
            &parallel,
            &cond_scope,
            "Parallel fan-out starts after scope guard",
        );
        parallel
    } else {
        cond_scope.clone()
    };

    let req_ids_ordered: Vec<ReqId> = requirements.keys().cloned().collect();
    let mut leaf_task_nodes: BTreeSet<NodeId> = BTreeSet::new();

    for req_id in &req_ids_ordered {
        let req = requirements.get(req_id).expect("exists").clone();
        let req_ctx: Vec<_> = context_items
            .values()
            .filter(|c| c.linked_requirements.contains(&req.id))
            .map(|c| c.id.clone())
            .collect();

        let (nid, kind) = if req.category == RequirementCategory::AcceptanceCriterion {
            let id = NodeId::new(format!("NODE-VAL-REQ-{task_counter:03}"));
            task_counter += 1;
            (id, NodeKind::Validate)
        } else if matches!(
            req.category,
            RequirementCategory::Constraint | RequirementCategory::Prohibition
        ) {
            // Constraints and prohibitions bind directly to the condition guard AND a verification check.
            task_nodes_by_req.insert(req.id.clone(), cond_scope.clone());
            if let Some(r_mut) = requirements.get_mut(&req.id) {
                r_mut.mapped_execution_nodes.push(cond_scope.clone());
            }
            edges.push(GraphEdge {
                from: req.id.to_string(),
                to: cond_scope.to_string(),
                from_dimension: GraphDimension::Requirement,
                to_dimension: GraphDimension::Execution,
                relation: EdgeRelation::ImplementedBy,
                rationale: format!(
                    "Constraint/prohibition {} enforced by scope condition",
                    req.id
                ),
            });
            for vid in &primary_verif_ids {
                if let Some(r_mut) = requirements.get_mut(&req.id) {
                    if !r_mut.mapped_verification_nodes.contains(vid) {
                        r_mut.mapped_verification_nodes.push(vid.clone());
                    }
                }
                if let Some(v_mut) = verification_nodes.get_mut(vid) {
                    v_mut.req_ids.push(req.id.clone());
                    if !v_mut.execution_node_ids.contains(&cond_scope) {
                        v_mut.execution_node_ids.push(cond_scope.clone());
                    }
                }
                edges.push(GraphEdge {
                    from: req.id.to_string(),
                    to: vid.to_string(),
                    from_dimension: GraphDimension::Requirement,
                    to_dimension: GraphDimension::Verification,
                    relation: EdgeRelation::VerifiedBy,
                    rationale: "Bound to project verification suite".into(),
                });
            }
            continue;
        } else {
            let id = NodeId::new(format!("NODE-TASK-{task_counter:03}"));
            task_counter += 1;
            (id, NodeKind::Task)
        };

        let mut node_scope = input.allowed_scope.clone();
        for ctx_id in &req_ctx {
            if let Some(ctx) = context_items.get(ctx_id) {
                if !node_scope.contains(&ctx.path) {
                    node_scope.push(ctx.path.clone());
                }
            }
        }

        execution_nodes.insert(
            nid.clone(),
            ExecutionNode {
                id: nid.clone(),
                kind,
                state: NodeState::Pending,
                title: req.title.clone(),
                description: req.text.clone(),
                req_ids: vec![req.id.clone()],
                context_ids: req_ctx,
                verification_ids: primary_verif_ids.clone(),
                allowed_scope: node_scope,
                forbidden_scope: derived_forbidden.clone(),
                retry_count: 0,
                max_retries: input.max_retries,
                assigned_agent: None,
            },
        );
        task_nodes_by_req.insert(req.id.clone(), nid.clone());
        leaf_task_nodes.insert(nid.clone());

        if let Some(r_mut) = requirements.get_mut(&req.id) {
            r_mut.mapped_execution_nodes.push(nid.clone());
            for vid in &primary_verif_ids {
                if !r_mut.mapped_verification_nodes.contains(vid) {
                    r_mut.mapped_verification_nodes.push(vid.clone());
                }
            }
        }
        for vid in &primary_verif_ids {
            if let Some(v_mut) = verification_nodes.get_mut(vid) {
                if !v_mut.req_ids.contains(&req.id) {
                    v_mut.req_ids.push(req.id.clone());
                }
                if !v_mut.execution_node_ids.contains(&nid) {
                    v_mut.execution_node_ids.push(nid.clone());
                }
            }
            edges.push(GraphEdge {
                from: req.id.to_string(),
                to: vid.to_string(),
                from_dimension: GraphDimension::Requirement,
                to_dimension: GraphDimension::Verification,
                relation: EdgeRelation::VerifiedBy,
                rationale: format!("Requirement {} verified by {}", req.id, vid),
            });
        }

        edges.push(GraphEdge {
            from: req.id.to_string(),
            to: nid.to_string(),
            from_dimension: GraphDimension::Requirement,
            to_dimension: GraphDimension::Execution,
            relation: EdgeRelation::ImplementedBy,
            rationale: format!("Requirement {} implemented by {}", req.id, nid),
        });

        let mut had_dep = false;
        for dep_req in &req.depends_on {
            if let Some(dep_node) = task_nodes_by_req.get(dep_req) {
                if dep_node != &nid {
                    add_exec_dep(
                        &mut edges,
                        &nid,
                        dep_node,
                        &format!(
                            "Derived from requirement dependency {} -> {}",
                            req.id, dep_req
                        ),
                    );
                    had_dep = true;
                }
            }
        }
        if !had_dep {
            add_exec_dep(
                &mut edges,
                &nid,
                &fork_anchor,
                "Execution task starts after planning/scope anchor",
            );
        }
    }

    let merge_anchor = if independent_tasks.len() >= 2 && !leaf_task_nodes.is_empty() {
        let merge = NodeId::new("NODE-MERGE-JOIN");
        execution_nodes.insert(
            merge.clone(),
            ExecutionNode {
                id: merge.clone(),
                kind: NodeKind::Merge,
                state: NodeState::Pending,
                title: "Merge parallel implementation branches".into(),
                description: "Consolidate branch outputs before full verification".into(),
                req_ids: Vec::new(),
                context_ids: Vec::new(),
                verification_ids: Vec::new(),
                allowed_scope: Vec::new(),
                forbidden_scope: derived_forbidden.clone(),
                retry_count: 0,
                max_retries: 0,
                assigned_agent: None,
            },
        );
        for task_id in &leaf_task_nodes {
            add_exec_dep(&mut edges, &merge, task_id, "Merge waits for task");
        }
        merge
    } else if !leaf_task_nodes.is_empty() {
        // Attach validation downstream of all leaf tasks via a dedicated suite validate node.
        let suite_val = NodeId::new("NODE-VALIDATE-SUITE");
        execution_nodes.insert(
            suite_val.clone(),
            ExecutionNode {
                id: suite_val.clone(),
                kind: NodeKind::Validate,
                state: NodeState::Pending,
                title: "Run owned verification suite".into(),
                description: "Execute contract-bound validators after implementation".into(),
                req_ids: req_ids_ordered.clone(),
                context_ids: Vec::new(),
                verification_ids: primary_verif_ids.clone(),
                allowed_scope: Vec::new(),
                forbidden_scope: derived_forbidden.clone(),
                retry_count: 0,
                max_retries: input.max_retries,
                assigned_agent: None,
            },
        );
        for task_id in &leaf_task_nodes {
            add_exec_dep(&mut edges, &suite_val, task_id, "Validation waits for task");
        }
        suite_val
    } else {
        cond_scope.clone()
    };

    let req_ids_ordered: Vec<ReqId> = requirements.keys().cloned().collect();
    let intelligence = analyze_prompt_intelligence(input.analysis);
    let (architecture, design_contract) =
        synthesize_architecture_and_design(input.analysis, &intelligence, input.repo_profile);

    // Register V2 browser/visual verification nodes when the DesignContract specifies multi-page UI contracts.
    let mut browser_verif_ids: Vec<VerifId> = Vec::new();
    if !design_contract.pages.is_empty() {
        let vid_browser = VerifId::new("VERIF-BROWSER");
        verification_nodes.insert(
            vid_browser.clone(),
            VerificationNode {
                id: vid_browser.clone(),
                title: format!(
                    "Independent browser functional & depth check ({} pages)",
                    design_contract.pages.len()
                ),
                method: VerificationMethod::BrowserFunctional,
                command_argv: Vec::new(),
                required: design_contract.pages.len() >= 3
                    || input
                        .analysis
                        .prompt
                        .raw_text
                        .to_ascii_lowercase()
                        .contains("browser"),
                req_ids: req_ids_ordered.clone(),
                execution_node_ids: Vec::new(),
                latest_evidence_id: None,
                freshness: axis_core::EvidenceFreshness::Missing,
            },
        );
        browser_verif_ids.push(vid_browser);

        let vid_visual = VerifId::new("VERIF-VISUAL");
        verification_nodes.insert(
            vid_visual.clone(),
            VerificationNode {
                id: vid_visual.clone(),
                title: "Responsive layout, asset health & visual screenshot check".into(),
                method: VerificationMethod::VisualAudit,
                command_argv: Vec::new(),
                required: design_contract.pages.len() >= 3
                    || input
                        .analysis
                        .prompt
                        .raw_text
                        .to_ascii_lowercase()
                        .contains("browser"),
                req_ids: req_ids_ordered.clone(),
                execution_node_ids: Vec::new(),
                latest_evidence_id: None,
                freshness: axis_core::EvidenceFreshness::Missing,
            },
        );
        browser_verif_ids.push(vid_visual);
    }

    let retry_anchor = NodeId::new("NODE-RETRY-POLICY");
    execution_nodes.insert(
        retry_anchor.clone(),
        ExecutionNode {
            id: retry_anchor.clone(),
            kind: NodeKind::Retry,
            state: NodeState::Pending,
            title: "Diagnostic retry & graph evolution gate".into(),
            description: "Evaluates failures and blocks identical retries without changed diagnosis/strategy.".into(),
            req_ids: Vec::new(),
            context_ids: Vec::new(),
            verification_ids: Vec::new(),
            allowed_scope: Vec::new(),
            forbidden_scope: derived_forbidden.clone(),
            retry_count: 0,
            max_retries: input.max_retries,
            assigned_agent: None,
        },
    );
    add_exec_dep(
        &mut edges,
        &retry_anchor,
        &merge_anchor,
        "Diagnostic gate inspects merged/validated execution",
    );

    let mut audit_verif_ids = primary_verif_ids;
    audit_verif_ids.extend(browser_verif_ids.iter().cloned());

    let final_audit = NodeId::new("NODE-FINAL-AUDIT");
    execution_nodes.insert(
        final_audit.clone(),
        ExecutionNode {
            id: final_audit.clone(),
            kind: NodeKind::FinalAudit,
            state: NodeState::Pending,
            title: "Final requirement coverage, page depth and fresh-evidence completion audit".into(),
            description: "Blocks completion until all requirements are mapped, implemented, and backed by fresh evidence.".into(),
            req_ids: req_ids_ordered,
            context_ids: Vec::new(),
            verification_ids: audit_verif_ids,
            allowed_scope: Vec::new(),
            forbidden_scope: derived_forbidden,
            retry_count: 0,
            max_retries: 0,
            assigned_agent: None,
        },
    );
    add_exec_dep(
        &mut edges,
        &final_audit,
        &retry_anchor,
        "Final audit is terminal gate",
    );

    let graph = UnifiedGraph {
        run_id: input.run_id,
        version: 1,
        created_at: Utc::now(),
        requirements,
        execution_nodes,
        context_items,
        verification_nodes,
        edges,
        conflicts: input.analysis.conflicts.clone(),
        ambiguities: input.analysis.ambiguities.clone(),
        intelligence: Some(intelligence),
        architecture: Some(architecture),
        design_contract: Some(design_contract),
        browser_verification: None,
    };

    verify_zero_silent_drops(&input.analysis.requirements, &graph)?;
    validate_graph(&graph)?;
    Ok(graph)
}

fn add_exec_dep(edges: &mut Vec<GraphEdge>, dependent: &NodeId, prerequisite: &NodeId, why: &str) {
    edges.push(GraphEdge {
        from: dependent.to_string(),
        to: prerequisite.to_string(),
        from_dimension: GraphDimension::Execution,
        to_dimension: GraphDimension::Execution,
        relation: EdgeRelation::DependsOn,
        rationale: why.to_string(),
    });
}

fn extract_path_hints(text: &str) -> Vec<String> {
    text.split_whitespace()
        .map(|w| w.trim_matches(|c: char| matches!(c, '`' | '"' | '\'' | ',' | ';' | '.')))
        .filter(|w| w.contains('/') || w.contains('.'))
        .map(|w| w.to_string())
        .collect()
}

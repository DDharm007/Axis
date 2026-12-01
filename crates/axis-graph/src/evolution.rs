use crate::validator::{compute_execution_petgraph, validate_graph};
use axis_core::{
    sha256_canonical, AxisError, EdgeRelation, EvidenceFreshness, ExecutionNode, GraphDimension,
    GraphEdge, GraphMutationKind, GraphVersionRecord, NodeId, NodeKind, NodeState, ReqId, Result,
    TransitionPermit, UnifiedGraph, VerifId, VerificationMethod, VerificationNode,
};
use chrono::Utc;
use petgraph::visit::Bfs;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GraphMutationRequest {
    pub kind: GraphMutationKind,
    pub target_node: Option<NodeId>,
    pub title: String,
    pub reason: String,
    pub new_scope: Vec<String>,
    pub affected_requirements: Vec<ReqId>,
    pub validator_command: Vec<String>,
}

/// Apply a validated dynamic mutation to the unified graph:
/// recalculates downstream dependencies, invalidates stale evidence, bumps graph version,
/// and validates structural + requirement traceability invariants before committing.
pub fn apply_graph_mutation(
    graph: &mut UnifiedGraph,
    req: &GraphMutationRequest,
) -> Result<GraphVersionRecord> {
    let previous_version = graph.version;
    let mut affected_nodes = BTreeSet::new();
    if let Some(target) = &req.target_node {
        if !graph.execution_nodes.contains_key(target) {
            return Err(AxisError::NotFound(format!(
                "target execution node {} not found for mutation",
                target
            )));
        }
        affected_nodes.insert(target.clone());
    }

    match req.kind {
        GraphMutationKind::AddPrerequisiteTask | GraphMutationKind::InsertDynamicRecoveryTask => {
            let target = req.target_node.clone().ok_or_else(|| {
                AxisError::GraphInvariant(
                    "target_node required for adding prerequisite/dynamic task".into(),
                )
            })?;
            let new_id = next_dynamic_node_id(graph, "NODE-DYN");
            let target_clone = graph.execution_nodes.get(&target).unwrap().clone();
            let linked_reqs = if req.affected_requirements.is_empty() {
                target_clone.req_ids.clone()
            } else {
                req.affected_requirements.clone()
            };
            let new_node = ExecutionNode {
                id: new_id.clone(),
                kind: NodeKind::Dynamic,
                state: NodeState::Ready,
                title: req.title.clone(),
                description: req.reason.clone(),
                req_ids: linked_reqs.clone(),
                context_ids: target_clone.context_ids.clone(),
                verification_ids: target_clone.verification_ids.clone(),
                allowed_scope: if req.new_scope.is_empty() {
                    target_clone.allowed_scope.clone()
                } else {
                    req.new_scope.clone()
                },
                forbidden_scope: target_clone.forbidden_scope.clone(),
                retry_count: 0,
                max_retries: target_clone.max_retries,
                assigned_agent: None,
            };
            graph.execution_nodes.insert(new_id.clone(), new_node);

            // Rewire: target now depends on new_id; new_id preserves target's prior prerequisites.
            let old_prereqs: Vec<String> = graph
                .edges
                .iter()
                .filter(|e| {
                    e.from_dimension == GraphDimension::Execution
                        && e.to_dimension == GraphDimension::Execution
                        && e.relation == EdgeRelation::DependsOn
                        && e.from == target.as_str()
                })
                .map(|e| e.to.clone())
                .collect();

            for prereq in old_prereqs {
                graph.edges.push(GraphEdge {
                    from: new_id.to_string(),
                    to: prereq,
                    from_dimension: GraphDimension::Execution,
                    to_dimension: GraphDimension::Execution,
                    relation: EdgeRelation::DependsOn,
                    rationale: "Inherited prerequisite during dynamic graph evolution".into(),
                });
            }

            graph.edges.push(GraphEdge {
                from: target.to_string(),
                to: new_id.to_string(),
                from_dimension: GraphDimension::Execution,
                to_dimension: GraphDimension::Execution,
                relation: EdgeRelation::DependsOn,
                rationale: req.reason.clone(),
            });
            graph.edges.push(GraphEdge {
                from: new_id.to_string(),
                to: target.to_string(),
                from_dimension: GraphDimension::Execution,
                to_dimension: GraphDimension::Execution,
                relation: EdgeRelation::SpawnedFrom,
                rationale: req.reason.clone(),
            });
            for rid in &linked_reqs {
                if let Some(r_mut) = graph.requirements.get_mut(rid) {
                    if !r_mut.mapped_execution_nodes.contains(&new_id) {
                        r_mut.mapped_execution_nodes.push(new_id.clone());
                    }
                }
            }
            if let Some(t_mut) = graph.execution_nodes.get_mut(&target) {
                if t_mut.state == NodeState::Running
                    || t_mut.state == NodeState::Failed
                    || t_mut.state == NodeState::Ready
                {
                    t_mut.state = NodeState::Pending;
                }
            }
            affected_nodes.insert(new_id);
        }
        GraphMutationKind::InsertValidateNode => {
            let target = req.target_node.clone().ok_or_else(|| {
                AxisError::GraphInvariant("target_node required for InsertValidateNode".into())
            })?;
            let vid = VerifId::new(format!("VERIF-DYN-{}", graph.verification_nodes.len() + 1));
            let val_node_id = next_dynamic_node_id(graph, "NODE-VAL-DYN");
            let linked_reqs = if req.affected_requirements.is_empty() {
                graph.execution_nodes[&target].req_ids.clone()
            } else {
                req.affected_requirements.clone()
            };
            graph.verification_nodes.insert(
                vid.clone(),
                VerificationNode {
                    id: vid.clone(),
                    title: req.title.clone(),
                    method: VerificationMethod::CustomCommand,
                    command_argv: req.validator_command.clone(),
                    required: true,
                    req_ids: linked_reqs.clone(),
                    execution_node_ids: vec![val_node_id.clone()],
                    latest_evidence_id: None,
                    freshness: EvidenceFreshness::Missing,
                },
            );
            graph.execution_nodes.insert(
                val_node_id.clone(),
                ExecutionNode {
                    id: val_node_id.clone(),
                    kind: NodeKind::Validate,
                    state: NodeState::Pending,
                    title: req.title.clone(),
                    description: req.reason.clone(),
                    req_ids: linked_reqs.clone(),
                    context_ids: Vec::new(),
                    verification_ids: vec![vid.clone()],
                    allowed_scope: Vec::new(),
                    forbidden_scope: graph.execution_nodes[&target].forbidden_scope.clone(),
                    retry_count: 0,
                    max_retries: 2,
                    assigned_agent: None,
                },
            );
            graph.edges.push(GraphEdge {
                from: val_node_id.to_string(),
                to: target.to_string(),
                from_dimension: GraphDimension::Execution,
                to_dimension: GraphDimension::Execution,
                relation: EdgeRelation::DependsOn,
                rationale: req.reason.clone(),
            });
            if let Some(final_audit) = graph
                .execution_nodes
                .values()
                .find(|n| n.kind == NodeKind::FinalAudit)
                .map(|n| n.id.clone())
            {
                graph.edges.push(GraphEdge {
                    from: final_audit.to_string(),
                    to: val_node_id.to_string(),
                    from_dimension: GraphDimension::Execution,
                    to_dimension: GraphDimension::Execution,
                    relation: EdgeRelation::DependsOn,
                    rationale: "FinalAudit waits for dynamic validation node".into(),
                });
            }
            for rid in &linked_reqs {
                if let Some(r_mut) = graph.requirements.get_mut(rid) {
                    if !r_mut.mapped_verification_nodes.contains(&vid) {
                        r_mut.mapped_verification_nodes.push(vid.clone());
                    }
                }
            }
            affected_nodes.insert(val_node_id);
        }
        GraphMutationKind::SplitTask => {
            let target = req.target_node.clone().ok_or_else(|| {
                AxisError::GraphInvariant("target_node required for SplitTask".into())
            })?;
            let split_id = next_dynamic_node_id(graph, "NODE-SPLIT");
            let base = graph.execution_nodes[&target].clone();
            graph.execution_nodes.insert(
                split_id.clone(),
                ExecutionNode {
                    id: split_id.clone(),
                    kind: NodeKind::Dynamic,
                    state: NodeState::Pending,
                    title: req.title.clone(),
                    description: req.reason.clone(),
                    req_ids: base.req_ids.clone(),
                    context_ids: base.context_ids.clone(),
                    verification_ids: base.verification_ids.clone(),
                    allowed_scope: if req.new_scope.is_empty() {
                        base.allowed_scope.clone()
                    } else {
                        req.new_scope.clone()
                    },
                    forbidden_scope: base.forbidden_scope.clone(),
                    retry_count: 0,
                    max_retries: base.max_retries,
                    assigned_agent: None,
                },
            );
            graph.edges.push(GraphEdge {
                from: split_id.to_string(),
                to: target.to_string(),
                from_dimension: GraphDimension::Execution,
                to_dimension: GraphDimension::Execution,
                relation: EdgeRelation::DependsOn,
                rationale: req.reason.clone(),
            });
            if let Some(final_audit) = graph
                .execution_nodes
                .values()
                .find(|n| n.kind == NodeKind::FinalAudit)
                .map(|n| n.id.clone())
            {
                graph.edges.push(GraphEdge {
                    from: final_audit.to_string(),
                    to: split_id.to_string(),
                    from_dimension: GraphDimension::Execution,
                    to_dimension: GraphDimension::Execution,
                    relation: EdgeRelation::DependsOn,
                    rationale: "FinalAudit waits for split subtask".into(),
                });
            }
            affected_nodes.insert(split_id);
        }
        GraphMutationKind::MarkBlocked => {
            let target = req.target_node.clone().ok_or_else(|| {
                AxisError::GraphInvariant("target_node required for MarkBlocked".into())
            })?;
            let node = graph.execution_nodes.get_mut(&target).unwrap();
            node.state = node.state.transition(
                NodeState::Blocked,
                target.as_str(),
                &TransitionPermit::Scheduler,
            )?;
            for rid in &node.req_ids {
                if let Some(r_mut) = graph.requirements.get_mut(rid) {
                    r_mut.blocked = true;
                    r_mut.block_reason = Some(req.reason.clone());
                }
            }
        }
        GraphMutationKind::RequestHumanApproval => {
            let approval_id = next_dynamic_node_id(graph, "NODE-APPROVAL");
            graph.execution_nodes.insert(
                approval_id.clone(),
                ExecutionNode {
                    id: approval_id.clone(),
                    kind: NodeKind::HumanApproval,
                    state: NodeState::Blocked,
                    title: req.title.clone(),
                    description: req.reason.clone(),
                    req_ids: req.affected_requirements.clone(),
                    context_ids: Vec::new(),
                    verification_ids: Vec::new(),
                    allowed_scope: Vec::new(),
                    forbidden_scope: Vec::new(),
                    retry_count: 0,
                    max_retries: 0,
                    assigned_agent: None,
                },
            );
            if let Some(target) = &req.target_node {
                graph.edges.push(GraphEdge {
                    from: target.to_string(),
                    to: approval_id.to_string(),
                    from_dimension: GraphDimension::Execution,
                    to_dimension: GraphDimension::Execution,
                    relation: EdgeRelation::DependsOn,
                    rationale: req.reason.clone(),
                });
            }
            affected_nodes.insert(approval_id);
        }
        GraphMutationKind::UpdateScope => {
            let target = req.target_node.clone().ok_or_else(|| {
                AxisError::GraphInvariant("target_node required for UpdateScope".into())
            })?;
            let node = graph.execution_nodes.get_mut(&target).unwrap();
            for s in &req.new_scope {
                if !node.allowed_scope.contains(s) {
                    node.allowed_scope.push(s.clone());
                }
            }
        }
        GraphMutationKind::RewriteDependency => {
            let target = req.target_node.clone().ok_or_else(|| {
                AxisError::GraphInvariant("target_node required for RewriteDependency".into())
            })?;
            if let Some(other) = req.new_scope.first() {
                graph.edges.push(GraphEdge {
                    from: target.to_string(),
                    to: other.clone(),
                    from_dimension: GraphDimension::Execution,
                    to_dimension: GraphDimension::Execution,
                    relation: EdgeRelation::DependsOn,
                    rationale: req.reason.clone(),
                });
            }
        }
        GraphMutationKind::InvalidateStaleEvidence => {}
    }

    // Invalidate downstream evidence and demote downstream VERIFIED nodes.
    let downstream = collect_downstream(graph, &affected_nodes);
    let mut affected_reqs = BTreeSet::new();
    for nid in &downstream {
        if let Some(node) = graph.execution_nodes.get_mut(nid) {
            if node.state == NodeState::Verified {
                node.state = node.state.transition(
                    NodeState::Completed,
                    nid.as_str(),
                    &TransitionPermit::EvidenceInvalidated {
                        reason: req.reason.clone(),
                    },
                )?;
            }
            for vid in &node.verification_ids {
                if let Some(v_mut) = graph.verification_nodes.get_mut(vid) {
                    if v_mut.freshness == EvidenceFreshness::Fresh {
                        v_mut.freshness = EvidenceFreshness::Stale;
                    }
                }
            }
            for rid in &node.req_ids {
                affected_reqs.insert(rid.clone());
            }
        }
    }
    for rid in &req.affected_requirements {
        affected_reqs.insert(rid.clone());
    }

    graph.version += 1;
    graph.created_at = Utc::now();
    validate_graph(graph)?;

    Ok(GraphVersionRecord {
        run_id: graph.run_id.clone(),
        version: graph.version,
        previous_version: Some(previous_version),
        mutation_kind: Some(req.kind),
        reason: req.reason.clone(),
        affected_nodes: downstream.into_iter().collect(),
        affected_requirements: affected_reqs.into_iter().collect(),
        graph_sha256: sha256_canonical(graph)?,
        created_at: Utc::now(),
    })
}

fn next_dynamic_node_id(graph: &UnifiedGraph, prefix: &str) -> NodeId {
    let mut n = 1usize;
    loop {
        let candidate = NodeId::new(format!("{prefix}-{n:03}"));
        if !graph.execution_nodes.contains_key(&candidate) {
            return candidate;
        }
        n += 1;
    }
}

fn collect_downstream(graph: &UnifiedGraph, seeds: &BTreeSet<NodeId>) -> BTreeSet<NodeId> {
    let (pg, idx_map) = compute_execution_petgraph(graph);
    let mut out = seeds.clone();
    for seed in seeds {
        if let Some(&start_idx) = idx_map.get(seed) {
            let mut bfs = Bfs::new(&pg, start_idx);
            while let Some(nx) = bfs.next(&pg) {
                out.insert(pg[nx].clone());
            }
        }
    }
    out
}

use axis_core::{
    AxisError, EdgeRelation, EvidenceFreshness, GraphDimension, NodeId, NodeKind, NodeState,
    Result, UnifiedGraph,
};
use petgraph::algo::{is_cyclic_directed, toposort};
use petgraph::graph::DiGraph;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GraphValidationReport {
    pub valid: bool,
    pub node_count: usize,
    pub edge_count: usize,
    pub topological_order: Vec<NodeId>,
    pub unmapped_requirements: Vec<String>,
    pub issues: Vec<String>,
}

/// Build a `petgraph::DiGraph` for execution-node prerequisite ordering (`prerequisite -> dependent`).
pub fn compute_execution_petgraph(
    graph: &UnifiedGraph,
) -> (
    DiGraph<NodeId, EdgeRelation>,
    BTreeMap<NodeId, petgraph::graph::NodeIndex>,
) {
    let mut pg = DiGraph::new();
    let mut idx_map = BTreeMap::new();
    for nid in graph.execution_nodes.keys() {
        let idx = pg.add_node(nid.clone());
        idx_map.insert(nid.clone(), idx);
    }
    for edge in &graph.edges {
        if edge.from_dimension == GraphDimension::Execution
            && edge.to_dimension == GraphDimension::Execution
            && matches!(
                edge.relation,
                EdgeRelation::DependsOn | EdgeRelation::Blocks
            )
        {
            let dependent = NodeId::new(&edge.from);
            let prereq = NodeId::new(&edge.to);
            if let (Some(&p_idx), Some(&d_idx)) = (idx_map.get(&prereq), idx_map.get(&dependent)) {
                pg.add_edge(p_idx, d_idx, edge.relation);
            }
        }
    }
    (pg, idx_map)
}

/// Compute topological execution sequence (`prerequisites` before `dependents`).
pub fn topological_execution_order(graph: &UnifiedGraph) -> Result<Vec<NodeId>> {
    let (pg, _) = compute_execution_petgraph(graph);
    match toposort(&pg, None) {
        Ok(indices) => Ok(indices.into_iter().map(|i| pg[i].clone()).collect()),
        Err(cycle) => Err(AxisError::CycleDetected(pg[cycle.node_id()].to_string())),
    }
}

/// Validate structural, traceability, acyclicity, and verification invariants on a `UnifiedGraph`.
pub fn validate_graph(graph: &UnifiedGraph) -> Result<GraphValidationReport> {
    let mut issues = Vec::new();
    let (pg, _) = compute_execution_petgraph(graph);

    if is_cyclic_directed(&pg) {
        return Err(AxisError::CycleDetected(
            "execution dependency graph contains a directed cycle".into(),
        ));
    }

    let order = topological_execution_order(graph)?;

    // Verify all edge endpoints exist in their declared dimension.
    for edge in &graph.edges {
        if !endpoint_exists(graph, edge.from_dimension, &edge.from) {
            issues.push(format!(
                "dangling edge source {} in {:?}",
                edge.from, edge.from_dimension
            ));
        }
        if !endpoint_exists(graph, edge.to_dimension, &edge.to) {
            issues.push(format!(
                "dangling edge target {} in {:?}",
                edge.to, edge.to_dimension
            ));
        }
    }

    // Verify every requirement maps to >=1 execution node and >=1 verification node.
    let mut unmapped = Vec::new();
    for (req_id, req) in &graph.requirements {
        if req.mapped_execution_nodes.is_empty() || req.mapped_verification_nodes.is_empty() {
            unmapped.push(req_id.to_string());
        }
    }
    if !unmapped.is_empty() {
        return Err(AxisError::RequirementCoverage(format!(
            "unmapped requirements lack execution or verification coverage: {}",
            unmapped.join(", ")
        )));
    }

    // Verify no node is VERIFIED without fresh verification evidence.
    for (nid, node) in &graph.execution_nodes {
        if node.state == NodeState::Verified {
            let has_fresh = node.verification_ids.iter().any(|vid| {
                graph.verification_nodes.get(vid).is_some_and(|v| {
                    v.freshness == EvidenceFreshness::Fresh && v.latest_evidence_id.is_some()
                })
            });
            if !has_fresh {
                return Err(AxisError::VerificationGateFailed {
                    node_id: nid.to_string(),
                    reason: "node state is VERIFIED without fresh linked verification evidence"
                        .into(),
                });
            }
        }
    }

    let has_final_audit = graph
        .execution_nodes
        .values()
        .any(|n| n.kind == NodeKind::FinalAudit);
    if !has_final_audit {
        issues.push("missing terminal FINAL_AUDIT execution node".into());
    }

    if !issues.is_empty() {
        return Err(AxisError::GraphInvariant(issues.join("; ")));
    }

    Ok(GraphValidationReport {
        valid: true,
        node_count: graph.execution_nodes.len(),
        edge_count: graph.edges.len(),
        topological_order: order,
        unmapped_requirements: unmapped,
        issues,
    })
}

fn endpoint_exists(graph: &UnifiedGraph, dim: GraphDimension, id: &str) -> bool {
    match dim {
        GraphDimension::Requirement => graph.requirements.contains_key(&id.into()),
        GraphDimension::Execution | GraphDimension::Dependency => {
            graph.execution_nodes.contains_key(&id.into())
        }
        GraphDimension::Context => graph.context_items.contains_key(&id.into()),
        GraphDimension::Verification => graph.verification_nodes.contains_key(&id.into()),
    }
}

use axis_core::{EdgeRelation, GraphDimension, NodeId, NodeKind, NodeState, UnifiedGraph};
use std::collections::{BTreeMap, BTreeSet};

/// Return all prerequisite execution node IDs that `node_id` directly depends on.
pub fn node_prerequisites(graph: &UnifiedGraph, node_id: &NodeId) -> Vec<NodeId> {
    let mut prereqs = BTreeSet::new();
    for edge in &graph.edges {
        if edge.from_dimension == GraphDimension::Execution
            && edge.to_dimension == GraphDimension::Execution
            && matches!(
                edge.relation,
                EdgeRelation::DependsOn | EdgeRelation::Blocks
            )
            && edge.from == node_id.as_str()
        {
            prereqs.insert(NodeId::new(&edge.to));
        }
    }
    prereqs.into_iter().collect()
}

/// Promote eligible `Pending` execution nodes to `Ready` based on satisfied dependencies.
/// Returns the sorted list of newly promoted node IDs.
pub fn refresh_readiness(graph: &mut UnifiedGraph) -> Vec<NodeId> {
    let snapshot: BTreeMap<NodeId, (NodeKind, NodeState)> = graph
        .execution_nodes
        .iter()
        .map(|(id, n)| (id.clone(), (n.kind, n.state)))
        .collect();

    let mut promoted = Vec::new();
    let candidate_ids: Vec<NodeId> = graph
        .execution_nodes
        .iter()
        .filter(|(_, n)| n.state == NodeState::Pending)
        .map(|(id, _)| id.clone())
        .collect();

    for nid in candidate_ids {
        let node_kind = snapshot[&nid].0;
        let prereqs = node_prerequisites(graph, &nid);
        let deps_satisfied = prereqs.iter().all(|pid| {
            snapshot.get(pid).is_some_and(|(_, st)| {
                matches!(
                    st,
                    NodeState::Completed | NodeState::Verified | NodeState::Skipped
                )
            })
        });

        let final_audit_ready = if node_kind == NodeKind::FinalAudit {
            snapshot.iter().all(|(other_id, (k, st))| {
                if other_id == &nid {
                    return true;
                }
                match k {
                    NodeKind::Task | NodeKind::Dynamic | NodeKind::Validate => {
                        matches!(st, NodeState::Verified | NodeState::Skipped)
                    }
                    _ => matches!(
                        st,
                        NodeState::Completed | NodeState::Verified | NodeState::Skipped
                    ),
                }
            })
        } else {
            true
        };

        if deps_satisfied && final_audit_ready {
            if let Some(node) = graph.execution_nodes.get_mut(&nid) {
                node.state = NodeState::Ready;
                promoted.push(nid);
            }
        }
    }

    promoted
}

/// Return all currently `Ready` (or recovered `Retrying` whose prerequisites are satisfied)
/// execution nodes ordered deterministically by phase priority then ID.
pub fn ready_nodes(graph: &UnifiedGraph) -> Vec<NodeId> {
    let mut ready: Vec<(u8, NodeId)> = graph
        .execution_nodes
        .values()
        .filter(|n| {
            matches!(n.state, NodeState::Ready | NodeState::Retrying)
                && node_prerequisites(graph, &n.id).iter().all(|pid| {
                    graph.execution_nodes.get(pid).is_some_and(|p| {
                        matches!(
                            p.state,
                            NodeState::Completed | NodeState::Verified | NodeState::Skipped
                        )
                    })
                })
        })
        .map(|n| (kind_priority(n.kind), n.id.clone()))
        .collect();
    ready.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.cmp(&b.1)));
    ready.into_iter().map(|(_, id)| id).collect()
}

/// True when `FinalAudit` is `Verified` and no active `Pending|Ready|Running|Failed|Blocked|Retrying` nodes remain.
pub fn is_execution_verified(graph: &UnifiedGraph) -> bool {
    let has_audit_verified = graph
        .execution_nodes
        .values()
        .any(|n| n.kind == NodeKind::FinalAudit && n.state == NodeState::Verified);
    let has_incomplete = graph.execution_nodes.values().any(|n| {
        matches!(
            n.state,
            NodeState::Pending
                | NodeState::Ready
                | NodeState::Running
                | NodeState::Failed
                | NodeState::Retrying
                | NodeState::Blocked
                | NodeState::Completed
        )
    });
    has_audit_verified && !has_incomplete
}

fn kind_priority(kind: NodeKind) -> u8 {
    match kind {
        NodeKind::Checkpoint => 0,
        NodeKind::Decision => 1,
        NodeKind::HumanApproval => 2,
        NodeKind::Condition => 3,
        NodeKind::Parallel => 4,
        NodeKind::Dynamic => 5,
        NodeKind::Task => 6,
        NodeKind::Merge => 7,
        NodeKind::Validate => 8,
        NodeKind::Retry => 9,
        NodeKind::FinalAudit => 10,
    }
}

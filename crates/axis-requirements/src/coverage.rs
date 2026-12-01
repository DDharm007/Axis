use axis_core::{
    AmbiguityFlag, AxisError, ConflictItem, CoverageReport, NodeState, ReqId, Requirement, Result,
    UnifiedGraph,
};
use std::collections::BTreeSet;

/// Status view used to summarize per-requirement implementation and verification coverage.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RequirementStatusView {
    pub req_id: ReqId,
    pub mapped: bool,
    pub implemented: bool,
    pub verified: bool,
    pub blocked: bool,
}

/// Build a requirement coverage report from a `UnifiedGraph`, identifying mapped,
/// implemented, verified, unmapped, blocked, and unverified requirements.
pub fn build_coverage_report(graph: &UnifiedGraph) -> CoverageReport {
    let total_requirements = graph.requirements.len();
    let mut mapped_requirements = 0usize;
    let mut implemented_requirements = 0usize;
    let mut verified_requirements = 0usize;
    let mut unmapped_requirements = Vec::new();
    let mut blocked_requirements = Vec::new();
    let mut unverified_requirements = Vec::new();

    for (req_id, req) in &graph.requirements {
        let exec_nodes: Vec<_> = req
            .mapped_execution_nodes
            .iter()
            .filter_map(|nid| graph.execution_nodes.get(nid))
            .collect();
        let verif_nodes: Vec<_> = req
            .mapped_verification_nodes
            .iter()
            .filter_map(|vid| graph.verification_nodes.get(vid))
            .collect();

        let is_mapped = !exec_nodes.is_empty() && !verif_nodes.is_empty();
        if is_mapped {
            mapped_requirements += 1;
        } else {
            unmapped_requirements.push(req_id.clone());
        }

        let is_blocked = req.blocked
            || exec_nodes
                .iter()
                .any(|n| matches!(n.state, NodeState::Blocked | NodeState::Failed));
        if is_blocked {
            blocked_requirements.push(req_id.clone());
        }

        let is_implemented = !exec_nodes.is_empty()
            && exec_nodes
                .iter()
                .all(|n| matches!(n.state, NodeState::Completed | NodeState::Verified));
        if is_implemented {
            implemented_requirements += 1;
        }

        let is_verified = is_implemented
            && !verif_nodes.is_empty()
            && exec_nodes.iter().all(|n| n.state == NodeState::Verified)
            && verif_nodes
                .iter()
                .all(|v| v.freshness == axis_core::EvidenceFreshness::Fresh);

        if is_verified {
            verified_requirements += 1;
        } else {
            unverified_requirements.push(req_id.clone());
        }
    }

    let ambiguities: Vec<AmbiguityFlag> = graph.ambiguities.clone();
    let conflicts: Vec<ConflictItem> = graph.conflicts.clone();

    CoverageReport {
        total_requirements,
        mapped_requirements,
        implemented_requirements,
        verified_requirements,
        unmapped_requirements,
        blocked_requirements,
        unverified_requirements,
        ambiguities,
        conflicts,
    }
}

/// Ensure every requirement ID in the baseline extracted set still exists in the compiled graph.
pub fn verify_zero_silent_drops(
    baseline_requirements: &[Requirement],
    graph: &UnifiedGraph,
) -> Result<()> {
    let present: BTreeSet<&ReqId> = graph.requirements.keys().collect();
    let missing: Vec<String> = baseline_requirements
        .iter()
        .filter(|r| !present.contains(&r.id))
        .map(|r| format!("{} ({})", r.id, r.title))
        .collect();
    if missing.is_empty() {
        Ok(())
    } else {
        Err(AxisError::RequirementCoverage(format!(
            "requirements silently dropped during planning/compilation: {}",
            missing.join(", ")
        )))
    }
}

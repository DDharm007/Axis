use crate::ledger::{verify_evidence_chain, ChainVerification};
use crate::snapshot::capture_workspace_snapshot;
use axis_core::{
    AxisConfig, CoverageReport, EvidenceFreshness, EvidenceVerdict, LifecyclePhase, NodeKind,
    NodeState, Result, RunId, TransitionPermit,
};
use axis_graph::validate_graph;
use axis_requirements::build_coverage_report;
use axis_runtime::AxisStore;
use chrono::Utc;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditOutcome {
    pub passed: bool,
    pub run_id: RunId,
    pub graph_version: u32,
    pub chain_verification: ChainVerification,
    pub coverage: CoverageReport,
    pub blockers: Vec<String>,
    pub unverified_disclosures: Vec<String>,
}

/// Evaluate the full completion gate for a run:
/// - Verifies hash-linked evidence ledger & external user anchor
/// - Verifies live workspace tree snapshot still matches passing evidence (freshness check)
/// - Promotes `Completed` nodes to `Verified` ONLY when fresh PASS evidence covers them
/// - Blocks completion if any requirement is unmapped, blocked, unverified, or has unresolved failures.
pub async fn run_completion_audit(
    config: &AxisConfig,
    store: &AxisStore,
    run_id: &RunId,
) -> Result<AuditOutcome> {
    let run = store.get_run(run_id).await?;
    let mut graph = store.get_graph_snapshot(run_id, None).await?;
    let chain = verify_evidence_chain(config, store, run_id).await?;
    let mut blockers = Vec::new();
    let mut unverified_disclosures = Vec::new();

    if !chain.valid {
        blockers.push(format!("evidence integrity failed: {}", chain.reason));
    }

    let current_snapshot = capture_workspace_snapshot(&config.workspace_root)?;
    let evidence = store.list_evidence(run_id).await?;
    let failures = store.list_failures(run_id).await?;

    let unresolved_failures = failures.iter().filter(|f| !f.resolved).count();
    if unresolved_failures > 0 {
        blockers.push(format!(
            "{} unresolved failure record(s) remain; diagnose and supply RetryDelta",
            unresolved_failures
        ));
    }

    if !graph.conflicts.is_empty() {
        blockers.push(format!(
            "{} requirement conflict(s) detected and unresolved",
            graph.conflicts.len()
        ));
    }

    if let Some(ref bv) = graph.browser_verification {
        if bv.tree_snapshot_sha256.as_deref() != Some(current_snapshot.tree_sha256.as_str()) {
            blockers.push(
                "browser/visual verification report is stale (workspace modified after browser run)"
                    .into(),
            );
        }
        if bv.critical_defects > 0 {
            blockers.push(format!(
                "{} critical browser/visual defect(s) remain unresolved",
                bv.critical_defects
            ));
        }
        if !bv.passed {
            blockers.push("independent browser/visual verification did not pass".into());
        }
    }

    if let Some(ref vc) = graph.visual_critique {
        if let Some(latest_iter) = vc.iterations.last() {
            if latest_iter.tree_snapshot_sha256.as_deref()
                != Some(current_snapshot.tree_sha256.as_str())
            {
                blockers.push(
                    "visual critique report is stale (workspace modified after last visual iteration)"
                        .into(),
                );
            }
        }
        if vc.unresolved_critical > 0 || vc.unresolved_major > 0 {
            blockers.push(format!(
                "visual critique has {} critical and {} major unresolved findings",
                vc.unresolved_critical, vc.unresolved_major
            ));
        }
        if !vc.passed {
            blockers.push("12-dimension visual critique gate did not pass".into());
        }
    }

    // Reconcile verification node freshness against latest passing evidence + current workspace snapshot.
    for (vid, vnode) in graph.verification_nodes.iter_mut() {
        let latest_for_v = evidence.iter().rev().find(|e| &e.verif_id == vid);

        match latest_for_v {
            None => {
                vnode.freshness = EvidenceFreshness::Missing;
                if vnode.required {
                    blockers.push(format!(
                        "required validator {} has no execution evidence",
                        vid
                    ));
                } else {
                    unverified_disclosures.push(format!("optional validator {} not run", vid));
                }
            }
            Some(ev) => {
                vnode.latest_evidence_id = Some(ev.id.clone());
                let matches_graph = ev.graph_version == graph.version;
                let matches_tree = ev
                    .tree_snapshot_sha256
                    .as_deref()
                    .is_some_and(|h| h == current_snapshot.tree_sha256);

                if ev.verdict == EvidenceVerdict::Pass
                    && ev.freshness == EvidenceFreshness::Fresh
                    && !ev.timed_out
                    && matches_graph
                    && matches_tree
                    && chain.valid
                {
                    vnode.freshness = EvidenceFreshness::Fresh;
                } else {
                    vnode.freshness = EvidenceFreshness::Stale;
                    let reason = if ev.verdict != EvidenceVerdict::Pass {
                        format!("latest verdict is {:?}", ev.verdict)
                    } else if !matches_tree {
                        "workspace source files mutated after validator run".into()
                    } else if !matches_graph {
                        format!(
                            "evidence bound to older graph v{} (current v{})",
                            ev.graph_version, graph.version
                        )
                    } else {
                        "evidence marked stale".into()
                    };
                    if vnode.required {
                        blockers.push(format!("validator {} not fresh/passing: {}", vid, reason));
                    } else {
                        unverified_disclosures.push(format!("validator {} stale: {}", vid, reason));
                    }
                }
            }
        }
    }

    // Promote Completed Task/Dynamic/Validate nodes to Verified ONLY when all linked verification nodes are Fresh!
    let verif_freshness: std::collections::BTreeMap<_, _> = graph
        .verification_nodes
        .iter()
        .map(|(k, v)| (k.clone(), (v.freshness, v.latest_evidence_id.clone())))
        .collect();

    for (nid, node) in graph.execution_nodes.iter_mut() {
        if matches!(
            node.kind,
            NodeKind::Task | NodeKind::Dynamic | NodeKind::Validate | NodeKind::Condition
        ) && node.state == NodeState::Completed
        {
            let all_fresh = if !node.verification_ids.is_empty() {
                node.verification_ids.iter().all(|vid| {
                    verif_freshness
                        .get(vid)
                        .is_some_and(|(f, eid)| *f == EvidenceFreshness::Fresh && eid.is_some())
                })
            } else if node.kind == NodeKind::Condition && !verif_freshness.is_empty() {
                verif_freshness
                    .values()
                    .all(|(f, eid)| *f == EvidenceFreshness::Fresh && eid.is_some())
            } else {
                false
            };
            if all_fresh && blockers.is_empty() {
                let evid = node
                    .verification_ids
                    .iter()
                    .find_map(|vid| verif_freshness.get(vid).and_then(|(_, e)| e.clone()))
                    .or_else(|| verif_freshness.values().find_map(|(_, e)| e.clone()))
                    .unwrap_or_else(|| "EVID-VERIFIED".into());
                node.state = node.state.transition(
                    NodeState::Verified,
                    nid.as_str(),
                    &TransitionPermit::VerifiedByEvidence {
                        evidence_id: evid.to_string(),
                    },
                )?;
            }
        } else if node.state == NodeState::Verified {
            // Demote if evidence turned stale after source modification.
            let still_fresh = if !node.verification_ids.is_empty() {
                node.verification_ids.iter().all(|vid| {
                    verif_freshness
                        .get(vid)
                        .is_some_and(|(f, _)| *f == EvidenceFreshness::Fresh)
                })
            } else if node.kind == NodeKind::Condition && !verif_freshness.is_empty() {
                verif_freshness
                    .values()
                    .all(|(f, _)| *f == EvidenceFreshness::Fresh)
            } else {
                false
            };
            if !still_fresh {
                node.state = node.state.transition(
                    NodeState::Completed,
                    nid.as_str(),
                    &TransitionPermit::EvidenceInvalidated {
                        reason: "verification evidence became stale".into(),
                    },
                )?;
            }
        } else if matches!(node.kind, NodeKind::Task | NodeKind::Dynamic)
            && !matches!(node.state, NodeState::Verified | NodeState::Skipped)
        {
            blockers.push(format!("execution node {} is in state {}", nid, node.state));
        }
    }

    if let Err(err) = validate_graph(&graph) {
        blockers.push(format!("graph validation failed: {err}"));
    }

    let coverage = build_coverage_report(&graph);
    if !coverage.unmapped_requirements.is_empty() {
        blockers.push(format!(
            "unmapped requirements: {:?}",
            coverage.unmapped_requirements
        ));
    }
    if !coverage.blocked_requirements.is_empty() {
        blockers.push(format!(
            "blocked requirements: {:?}",
            coverage.blocked_requirements
        ));
    }
    if !coverage.ambiguities.is_empty() {
        for amb in &coverage.ambiguities {
            unverified_disclosures.push(format!(
                "ambiguous requirement {}: {}",
                amb.req_id, amb.reason
            ));
        }
    }
    if !coverage.unverified_requirements.is_empty() {
        blockers.push(format!(
            "unverified requirements remain: {:?}",
            coverage.unverified_requirements
        ));
    }

    let passed = blockers.is_empty() && coverage.unverified_requirements.is_empty() && chain.valid;

    if passed {
        if let Some(audit_node) = graph
            .execution_nodes
            .values_mut()
            .find(|n| n.kind == NodeKind::FinalAudit)
        {
            if audit_node.state == NodeState::Pending || audit_node.state == NodeState::Ready {
                if audit_node.state == NodeState::Pending {
                    audit_node.state = NodeState::Ready;
                }
                audit_node.state = audit_node.state.transition(
                    NodeState::Running,
                    audit_node.id.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
                audit_node.state = audit_node.state.transition(
                    NodeState::Completed,
                    audit_node.id.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
            }
            if audit_node.state == NodeState::Completed {
                audit_node.state = audit_node.state.transition(
                    NodeState::Verified,
                    audit_node.id.as_str(),
                    &TransitionPermit::VerifiedByEvidence {
                        evidence_id: chain.ledger_head.clone().unwrap_or_else(|| "AUDIT".into()),
                    },
                )?;
            }
        }
        if matches!(
            run.phase,
            LifecyclePhase::Execute | LifecyclePhase::Evaluate
        ) {
            store
                .update_run_phase(run_id, LifecyclePhase::Verify)
                .await?;
        }
        store
            .update_run_phase(run_id, LifecyclePhase::Report)
            .await?;
    }

    graph.version += 1;
    graph.created_at = Utc::now();
    store
        .save_graph_snapshot(
            &graph,
            None,
            if passed {
                "completion audit passed"
            } else {
                "completion audit blocked"
            },
        )
        .await?;

    Ok(AuditOutcome {
        passed,
        run_id: run_id.clone(),
        graph_version: graph.version,
        chain_verification: chain,
        coverage,
        blockers,
        unverified_disclosures,
    })
}

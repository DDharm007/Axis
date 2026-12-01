use crate::planner::{select_planning_mode, PlanningSignals};
use crate::state_machine::RuntimeEngine;
use axis_core::{
    short_fingerprint, AxisError, FailureCategory, FailureRecord, GraphMutationKind,
    GraphVersionRecord, LifecyclePhase, NodeId, NodeState, ReqId, Result, RetryDelta, RunId,
    TransitionPermit,
};
use axis_graph::{apply_graph_mutation, GraphMutationRequest};
use chrono::Utc;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuntimeObservation {
    pub node_id: NodeId,
    pub action_summary: String,
    pub error_output: String,
    pub affected_paths: Vec<String>,
    pub retry_delta: Option<RetryDelta>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FailureDiagnosis {
    pub fingerprint: String,
    pub category: FailureCategory,
    pub root_cause: String,
    pub proposed_mutation: GraphMutationKind,
    pub affected_requirements: Vec<ReqId>,
    pub retry_allowed: bool,
    pub block_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecoveryOutcome {
    pub diagnosis: FailureDiagnosis,
    pub graph_version: GraphVersionRecord,
    pub invalidated_evidence_count: u64,
    pub resumed_phase: LifecyclePhase,
    pub replanned_mode: String,
}

/// Classify a runtime error into a concrete `FailureCategory` and recovery mutation strategy.
pub fn classify_failure(error_output: &str) -> (FailureCategory, GraphMutationKind, String) {
    let lower = error_output.to_ascii_lowercase();
    if lower.contains("unresolved import")
        || lower.contains("modulenotfounderror")
        || lower.contains("cannot find module")
        || lower.contains("missing dependency")
        || lower.contains("no module named")
        || lower.contains("not found in")
    {
        return (
            FailureCategory::MissingDependency,
            GraphMutationKind::AddPrerequisiteTask,
            "Missing dependency or module detected; inject prerequisite installation/module task"
                .into(),
        );
    }
    if lower.contains("timed out") || lower.contains("timeout") {
        return (
            FailureCategory::ValidatorTimeout,
            GraphMutationKind::SplitTask,
            "Operation or validator timed out; split scope or adjust execution parameters".into(),
        );
    }
    if lower.contains("scope violation") || lower.contains("forbidden scope") {
        return (
            FailureCategory::ScopeViolation,
            GraphMutationKind::RequestHumanApproval,
            "Action exceeded declared write scope; escalate for explicit scope approval".into(),
        );
    }
    if lower.contains("ambiguous") || lower.contains("unclear") || lower.contains("contradict") {
        return (
            FailureCategory::AmbiguousRequirement,
            GraphMutationKind::RequestHumanApproval,
            "Ambiguous or conflicting requirement encountered; request human clarification".into(),
        );
    }
    if lower.contains("stale") || lower.contains("hash mismatch") {
        return (
            FailureCategory::StaleEvidence,
            GraphMutationKind::InsertValidateNode,
            "Evidence became stale after mutation; insert fresh validation node".into(),
        );
    }
    if lower.contains("permission denied") || lower.contains("access denied") {
        return (
            FailureCategory::PermissionDenied,
            GraphMutationKind::MarkBlocked,
            "Host/OS permission denied execution; mark node blocked until permissions resolve"
                .into(),
        );
    }
    if lower.contains("error[e")
        || lower.contains("could not compile")
        || lower.contains("syntaxerror")
        || lower.contains("typeerror")
    {
        return (
            FailureCategory::CompileError,
            GraphMutationKind::InsertDynamicRecoveryTask,
            "Compiler/type failure detected; insert targeted repair recovery node".into(),
        );
    }
    if lower.contains("test") || lower.contains("assertion") || lower.contains("failed") {
        return (
            FailureCategory::TestFailure,
            GraphMutationKind::InsertDynamicRecoveryTask,
            "Test failure observed; insert diagnostic repair task before re-validating".into(),
        );
    }

    (
        FailureCategory::Unknown,
        GraphMutationKind::InsertDynamicRecoveryTask,
        "Unexpected runtime failure; inject diagnostic recovery step".into(),
    )
}

/// Observe a runtime failure, diagnose root cause, block blind exact retries,
/// safely mutate the execution graph, invalidate stale evidence, and checkpoint recovery.
pub async fn observe_and_adapt(
    runtime: &RuntimeEngine,
    run_id: &RunId,
    obs: &RuntimeObservation,
) -> Result<RecoveryOutcome> {
    let run = runtime.store.get_run(run_id).await?;
    let mut graph = runtime.store.get_graph_snapshot(run_id, None).await?;
    let target_node = graph
        .execution_nodes
        .get(&obs.node_id)
        .ok_or_else(|| AxisError::NotFound(format!("node {}", obs.node_id)))?
        .clone();

    runtime
        .store
        .record_observation(
            run_id,
            Some(obs.node_id.as_str()),
            "runtime_failure",
            &serde_json::to_value(obs)?,
        )
        .await?;

    let (category, proposed_mutation, root_cause) = classify_failure(&obs.error_output);
    let fingerprint = short_fingerprint(&serde_json::json!({
        "node_id": obs.node_id,
        "action": obs.action_summary.trim(),
        "category": category,
    }))?;

    let existing_failures = runtime.store.list_failures(run_id).await?;
    let prior_same_fp: Vec<&FailureRecord> = existing_failures
        .iter()
        .filter(|f| f.fingerprint == fingerprint)
        .collect();

    let delta_valid = obs
        .retry_delta
        .as_ref()
        .is_some_and(RetryDelta::has_meaningful_change);

    // Block identical retry attempts when this exact fingerprint failed previously without a meaningful RetryDelta.
    if !prior_same_fp.is_empty() && !delta_valid {
        let attempt = prior_same_fp.len() as u32 + 1;
        let blocked_rec = FailureRecord {
            fingerprint: fingerprint.clone(),
            run_id: run_id.clone(),
            node_id: obs.node_id.clone(),
            attempt,
            category,
            action_summary: obs.action_summary.clone(),
            error_message: obs.error_output.chars().take(500).collect(),
            recorded_at: Utc::now(),
            resolved: false,
            retry_delta: None,
        };
        runtime.store.record_failure(&blocked_rec).await?;
        return Err(AxisError::DuplicateRetryBlocked {
            fingerprint,
            reason: "identical action failed previously; supply a meaningful RetryDelta (changed diagnosis, context, strategy, parameters, dependencies, or conditions)".into(),
        });
    }

    let attempt = target_node.retry_count + 1;
    if attempt > target_node.max_retries && target_node.max_retries > 0 {
        let _ = apply_graph_mutation(
            &mut graph,
            &GraphMutationRequest {
                kind: GraphMutationKind::MarkBlocked,
                target_node: Some(obs.node_id.clone()),
                title: "Retry budget exhausted".into(),
                reason: format!(
                    "node {} exceeded max_retries ({})",
                    obs.node_id, target_node.max_retries
                ),
                new_scope: Vec::new(),
                affected_requirements: target_node.req_ids.clone(),
                validator_command: Vec::new(),
            },
        );
        runtime
            .store
            .save_graph_snapshot(
                &graph,
                Some(GraphMutationKind::MarkBlocked),
                "retry budget exhausted",
            )
            .await?;
        return Err(AxisError::RetryBudgetExhausted {
            node_id: obs.node_id.to_string(),
            attempts: attempt,
        });
    }

    // Record failure attempt (marked resolved if RetryDelta accompanied the recovery).
    let failure_rec = FailureRecord {
        fingerprint: fingerprint.clone(),
        run_id: run_id.clone(),
        node_id: obs.node_id.clone(),
        attempt,
        category,
        action_summary: obs.action_summary.clone(),
        error_message: obs.error_output.chars().take(500).collect(),
        recorded_at: Utc::now(),
        resolved: delta_valid,
        retry_delta: obs.retry_delta.clone(),
    };
    runtime.store.record_failure(&failure_rec).await?;
    if delta_valid {
        if let Some(delta) = &obs.retry_delta {
            let _ = runtime
                .store
                .resolve_failure_fingerprint(run_id, &fingerprint, delta)
                .await;
        }
    }

    // Transition node cleanly: Running -> Failed -> Retrying (when delta_valid) or Failed -> Blocked/Pending via evolution.
    if let Some(node_mut) = graph.execution_nodes.get_mut(&obs.node_id) {
        node_mut.retry_count = attempt;
        if node_mut.state == NodeState::Running {
            node_mut.state = node_mut.state.transition(
                NodeState::Failed,
                obs.node_id.as_str(),
                &TransitionPermit::Scheduler,
            )?;
        }
        if node_mut.state == NodeState::Failed && delta_valid {
            node_mut.state = node_mut.state.transition(
                NodeState::Retrying,
                obs.node_id.as_str(),
                &TransitionPermit::RetryAuthorized {
                    diagnosis: root_cause.clone(),
                },
            )?;
        }
    }

    // Advance lifecycle through Observe -> Evaluate -> Adapt safely if currently Execute.
    let mut cur_phase = run.phase;
    if cur_phase == LifecyclePhase::Execute {
        cur_phase = runtime
            .advance_phase(run_id, LifecyclePhase::Observe)
            .await?
            .phase;
    }
    if cur_phase == LifecyclePhase::Observe {
        cur_phase = runtime
            .advance_phase(run_id, LifecyclePhase::Evaluate)
            .await?
            .phase;
    }
    if cur_phase == LifecyclePhase::Evaluate {
        cur_phase = runtime
            .advance_phase(run_id, LifecyclePhase::Adapt)
            .await?
            .phase;
    }

    let version_rec = apply_graph_mutation(
        &mut graph,
        &GraphMutationRequest {
            kind: proposed_mutation,
            target_node: Some(obs.node_id.clone()),
            title: format!("Recovery for {}: {:?}", obs.node_id, category),
            reason: root_cause.clone(),
            new_scope: obs.affected_paths.clone(),
            affected_requirements: target_node.req_ids.clone(),
            validator_command: Vec::new(),
        },
    )?;

    runtime
        .store
        .save_graph_snapshot(&graph, Some(proposed_mutation), &root_cause)
        .await?;

    let invalidated_count = runtime.store.mark_evidence_stale(run_id).await?;

    let decision = select_planning_mode(&PlanningSignals {
        requirement_count: graph.requirements.len(),
        repeated_failures: attempt.max(2),
        assumptions_invalidated: true,
        ..Default::default()
    });
    runtime
        .update_planning(run_id, decision.mode, &decision.rationale)
        .await?;

    let resumed_phase = if cur_phase == LifecyclePhase::Adapt {
        runtime
            .advance_phase(run_id, LifecyclePhase::Execute)
            .await?
            .phase
    } else {
        cur_phase
    };

    runtime
        .checkpoint(
            run_id,
            Some(obs.node_id.clone()),
            None,
            &format!(
                "recovered {} -> graph v{}",
                obs.node_id, version_rec.version
            ),
        )
        .await?;

    Ok(RecoveryOutcome {
        diagnosis: FailureDiagnosis {
            fingerprint,
            category,
            root_cause,
            proposed_mutation,
            affected_requirements: target_node.req_ids,
            retry_allowed: true,
            block_reason: None,
        },
        graph_version: version_rec,
        invalidated_evidence_count: invalidated_count,
        resumed_phase,
        replanned_mode: decision.mode.to_string(),
    })
}

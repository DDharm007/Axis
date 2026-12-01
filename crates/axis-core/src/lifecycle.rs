use crate::{AxisError, Result};
use serde::{Deserialize, Serialize};
use std::fmt;

/// Core AXIS execution lifecycle phases:
/// PROMPT -> ANALYZE -> REQUIREMENTS -> GRAPH -> PLAN -> EXECUTE -> OBSERVE -> EVALUATE -> ADAPT -> VERIFY -> REPORT
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum LifecyclePhase {
    Prompt,
    Analyze,
    Requirements,
    Graph,
    Plan,
    Execute,
    Observe,
    Evaluate,
    Adapt,
    Verify,
    Report,
}

impl LifecyclePhase {
    pub fn can_transition_to(self, next: Self) -> bool {
        if self == next {
            return true;
        }
        matches!(
            (self, next),
            (Self::Prompt, Self::Analyze)
                | (Self::Analyze, Self::Requirements)
                | (Self::Requirements, Self::Graph)
                | (Self::Graph, Self::Plan)
                | (Self::Plan, Self::Execute)
                | (Self::Execute, Self::Observe)
                | (Self::Execute, Self::Verify)
                | (Self::Observe, Self::Evaluate)
                | (Self::Evaluate, Self::Adapt)
                | (Self::Evaluate, Self::Verify)
                | (Self::Evaluate, Self::Execute)
                | (Self::Adapt, Self::Graph)
                | (Self::Adapt, Self::Plan)
                | (Self::Adapt, Self::Execute)
                | (Self::Verify, Self::Report)
                | (Self::Verify, Self::Observe)
                | (Self::Verify, Self::Adapt)
        )
    }

    pub fn transition(self, next: Self) -> Result<Self> {
        if self.can_transition_to(next) {
            Ok(next)
        } else {
            Err(AxisError::InvalidLifecycleTransition {
                from: self.to_string(),
                to: next.to_string(),
            })
        }
    }
}

impl fmt::Display for LifecyclePhase {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let name = match self {
            Self::Prompt => "PROMPT",
            Self::Analyze => "ANALYZE",
            Self::Requirements => "REQUIREMENTS",
            Self::Graph => "GRAPH",
            Self::Plan => "PLAN",
            Self::Execute => "EXECUTE",
            Self::Observe => "OBSERVE",
            Self::Evaluate => "EVALUATE",
            Self::Adapt => "ADAPT",
            Self::Verify => "VERIFY",
            Self::Report => "REPORT",
        };
        f.write_str(name)
    }
}

/// Supported node types in the execution graph.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum NodeKind {
    Task,
    Condition,
    Parallel,
    Merge,
    Validate,
    Decision,
    Retry,
    Checkpoint,
    Dynamic,
    HumanApproval,
    FinalAudit,
}

impl fmt::Display for NodeKind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let name = match self {
            Self::Task => "TASK",
            Self::Condition => "CONDITION",
            Self::Parallel => "PARALLEL",
            Self::Merge => "MERGE",
            Self::Validate => "VALIDATE",
            Self::Decision => "DECISION",
            Self::Retry => "RETRY",
            Self::Checkpoint => "CHECKPOINT",
            Self::Dynamic => "DYNAMIC",
            Self::HumanApproval => "HUMAN_APPROVAL",
            Self::FinalAudit => "FINAL_AUDIT",
        };
        f.write_str(name)
    }
}

/// Runtime states for execution graph nodes.
///
/// Invariant: `COMPLETED` never implies `VERIFIED`. Transitioning to `VERIFIED`
/// requires explicit fresh evidence via `TransitionPermit::VerifiedByEvidence`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum NodeState {
    #[default]
    Pending,
    Ready,
    Running,
    Blocked,
    Failed,
    Retrying,
    Completed,
    Verified,
    Skipped,
    Cancelled,
}

/// Authority proof required for privileged state transitions.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TransitionPermit {
    /// Normal scheduling / execution transition without verification elevation.
    Scheduler,
    /// Verification gate verified fresh evidence and passing acceptance criteria.
    VerifiedByEvidence { evidence_id: String },
    /// Relevant source or graph mutation invalidated previous verification.
    EvidenceInvalidated { reason: String },
    /// Operator / retry intelligence authorized retry after failure diagnosis.
    RetryAuthorized { diagnosis: String },
}

impl NodeState {
    pub fn is_terminal(self) -> bool {
        matches!(self, Self::Verified | Self::Skipped | Self::Cancelled)
    }

    pub fn transition(self, next: Self, node_id: &str, permit: &TransitionPermit) -> Result<Self> {
        if self == next {
            return Ok(next);
        }

        // Enforce strict Completed != Verified boundary.
        if next == Self::Verified {
            if self != Self::Completed {
                return Err(AxisError::InvalidNodeTransition {
                    from: self.to_string(),
                    to: next.to_string(),
                    reason: "only COMPLETED nodes can be promoted to VERIFIED".into(),
                });
            }
            return match permit {
                TransitionPermit::VerifiedByEvidence { evidence_id } if !evidence_id.is_empty() => {
                    Ok(Self::Verified)
                }
                _ => Err(AxisError::VerificationGateFailed {
                    node_id: node_id.to_string(),
                    reason: "COMPLETED cannot become VERIFIED without fresh validator evidence"
                        .into(),
                }),
            };
        }

        // Stale evidence invalidation demotes VERIFIED back to COMPLETED or READY.
        if self == Self::Verified && matches!(next, Self::Completed | Self::Ready | Self::Blocked) {
            return match permit {
                TransitionPermit::EvidenceInvalidated { .. } => Ok(next),
                _ => Err(AxisError::InvalidNodeTransition {
                    from: self.to_string(),
                    to: next.to_string(),
                    reason: "demoting a VERIFIED node requires EvidenceInvalidated permit".into(),
                }),
            };
        }

        // Retrying from Failed requires an explicit RetryAuthorized permit.
        if self == Self::Failed && next == Self::Retrying {
            return match permit {
                TransitionPermit::RetryAuthorized { diagnosis } if !diagnosis.trim().is_empty() => {
                    Ok(Self::Retrying)
                }
                _ => Err(AxisError::InvalidNodeTransition {
                    from: self.to_string(),
                    to: next.to_string(),
                    reason: "transition FAILED -> RETRYING requires a non-empty failure diagnosis"
                        .into(),
                }),
            };
        }

        let allowed = matches!(
            (self, next),
            (Self::Pending, Self::Ready)
                | (Self::Pending, Self::Blocked)
                | (Self::Pending, Self::Skipped)
                | (Self::Pending, Self::Cancelled)
                | (Self::Ready, Self::Running)
                | (Self::Ready, Self::Blocked)
                | (Self::Ready, Self::Skipped)
                | (Self::Ready, Self::Cancelled)
                | (Self::Running, Self::Completed)
                | (Self::Running, Self::Failed)
                | (Self::Running, Self::Blocked)
                | (Self::Running, Self::Cancelled)
                | (Self::Blocked, Self::Ready)
                | (Self::Blocked, Self::Pending)
                | (Self::Blocked, Self::Cancelled)
                | (Self::Failed, Self::Blocked)
                | (Self::Failed, Self::Cancelled)
                | (Self::Retrying, Self::Running)
                | (Self::Retrying, Self::Blocked)
                | (Self::Retrying, Self::Failed)
                | (Self::Retrying, Self::Cancelled)
                | (Self::Completed, Self::Running)
                | (Self::Completed, Self::Failed)
                | (Self::Completed, Self::Blocked)
                | (Self::Completed, Self::Cancelled)
        );

        if allowed {
            Ok(next)
        } else {
            Err(AxisError::InvalidNodeTransition {
                from: self.to_string(),
                to: next.to_string(),
                reason: "disallowed runtime state transition".into(),
            })
        }
    }
}

impl fmt::Display for NodeState {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let name = match self {
            Self::Pending => "PENDING",
            Self::Ready => "READY",
            Self::Running => "RUNNING",
            Self::Blocked => "BLOCKED",
            Self::Failed => "FAILED",
            Self::Retrying => "RETRYING",
            Self::Completed => "COMPLETED",
            Self::Verified => "VERIFIED",
            Self::Skipped => "SKIPPED",
            Self::Cancelled => "CANCELLED",
        };
        f.write_str(name)
    }
}

/// Adaptive planning modes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum PlanningMode {
    Direct,
    #[default]
    Compact,
    Deep,
    Replan,
}

impl fmt::Display for PlanningMode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let s = match self {
            Self::Direct => "DIRECT",
            Self::Compact => "COMPACT",
            Self::Deep => "DEEP",
            Self::Replan => "REPLAN",
        };
        f.write_str(s)
    }
}

/// Operational mode controlling read-only vs scoped-mutation policy.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "kebab-case")]
pub enum ExecutionMode {
    Answer,
    Research,
    Plan,
    Review,
    SecurityReview,
    #[default]
    Implement,
    Debug,
    Migration,
}

impl ExecutionMode {
    /// Parse an execution mode failing closed to `Answer` (strictest read-only) on unknown strings.
    pub fn parse_fail_closed(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "answer" => Self::Answer,
            "research" => Self::Research,
            "plan" | "plan-only" => Self::Plan,
            "review" | "review-only" => Self::Review,
            "security-review" | "security_review" => Self::SecurityReview,
            "implement" => Self::Implement,
            "debug" => Self::Debug,
            "migration" => Self::Migration,
            _ => Self::Answer,
        }
    }

    pub fn is_read_only(self) -> bool {
        matches!(
            self,
            Self::Answer | Self::Research | Self::Plan | Self::Review | Self::SecurityReview
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn completed_never_auto_verifies_without_evidence() {
        let err = NodeState::Completed
            .transition(NodeState::Verified, "NODE-1", &TransitionPermit::Scheduler)
            .expect_err("must reject unverified completion");
        assert!(matches!(err, AxisError::VerificationGateFailed { .. }));

        let ok = NodeState::Completed
            .transition(
                NodeState::Verified,
                "NODE-1",
                &TransitionPermit::VerifiedByEvidence {
                    evidence_id: "EVID-1".into(),
                },
            )
            .expect("fresh evidence unlocks VERIFIED");
        assert_eq!(ok, NodeState::Verified);
    }

    #[test]
    fn pending_cannot_jump_to_verified() {
        let err = NodeState::Pending
            .transition(
                NodeState::Verified,
                "NODE-2",
                &TransitionPermit::VerifiedByEvidence {
                    evidence_id: "EVID-1".into(),
                },
            )
            .expect_err("must require running and completion first");
        assert!(matches!(err, AxisError::InvalidNodeTransition { .. }));
    }

    #[test]
    fn unknown_execution_mode_fails_closed() {
        let mode = ExecutionMode::parse_fail_closed("totally-unknown-mode");
        assert_eq!(mode, ExecutionMode::Answer);
        assert!(mode.is_read_only());
    }

    #[test]
    fn lifecycle_allows_adaptive_recovery_loop() {
        let p = LifecyclePhase::Prompt
            .transition(LifecyclePhase::Analyze)
            .unwrap()
            .transition(LifecyclePhase::Requirements)
            .unwrap()
            .transition(LifecyclePhase::Graph)
            .unwrap()
            .transition(LifecyclePhase::Plan)
            .unwrap()
            .transition(LifecyclePhase::Execute)
            .unwrap()
            .transition(LifecyclePhase::Observe)
            .unwrap()
            .transition(LifecyclePhase::Evaluate)
            .unwrap()
            .transition(LifecyclePhase::Adapt)
            .unwrap()
            .transition(LifecyclePhase::Graph)
            .unwrap();
        assert_eq!(p, LifecyclePhase::Graph);
    }
}

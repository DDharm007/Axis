pub use axis_core::{PlanningDecision, PlanningMode, PlanningSignals};

/// Deterministically select planning mode (`DIRECT`, `COMPACT`, `DEEP`, `REPLAN`) and explain why.
pub fn select_planning_mode(signals: &PlanningSignals) -> PlanningDecision {
    let mut codes = Vec::new();
    let high_stakes = signals.security_sensitive
        || signals.destructive_risk
        || signals.architectural_impact
        || signals.conflict_count > 0;

    if signals.assumptions_invalidated || signals.scope_expanded || signals.repeated_failures >= 2 {
        if signals.assumptions_invalidated {
            codes.push("assumptions-invalidated".to_string());
        }
        if signals.scope_expanded {
            codes.push("scope-expanded".to_string());
        }
        if signals.repeated_failures >= 2 {
            codes.push("repeated-failures".to_string());
        }
        return PlanningDecision {
            mode: PlanningMode::Replan,
            context_depth: "subsystem".to_string(),
            verification_depth: "full".to_string(),
            rationale: format!(
                "Selected REPLAN because runtime conditions changed ({}).",
                codes.join(", ")
            ),
            reason_codes: codes,
        };
    }

    if (signals.read_only || signals.localized_single_file)
        && !high_stakes
        && signals.requirement_count <= 2
        && signals.ambiguity_count == 0
        && signals.dependency_fanout <= 2
    {
        if signals.read_only {
            codes.push("read-only-request".to_string());
        }
        if signals.localized_single_file {
            codes.push("localized-single-file".to_string());
        }
        return PlanningDecision {
            mode: PlanningMode::Direct,
            context_depth: "target".to_string(),
            verification_depth: if signals.strict_verification {
                "impact".to_string()
            } else {
                "targeted".to_string()
            },
            rationale: format!(
                "Selected DIRECT mode for low-fanout request ({}).",
                codes.join(", ")
            ),
            reason_codes: codes,
        };
    }

    if high_stakes
        || signals.requirement_count >= 6
        || signals.ambiguity_count >= 2
        || signals.dependency_fanout >= 8
        || signals.repo_file_count >= 250
        || signals.strict_verification
    {
        if signals.security_sensitive {
            codes.push("security-sensitive".to_string());
        }
        if signals.destructive_risk {
            codes.push("destructive-risk".to_string());
        }
        if signals.architectural_impact {
            codes.push("architectural-impact".to_string());
        }
        if signals.conflict_count > 0 {
            codes.push("conflicting-requirements".to_string());
        }
        if signals.requirement_count >= 6 {
            codes.push("high-requirement-count".to_string());
        }
        if signals.ambiguity_count >= 2 {
            codes.push("multiple-ambiguities".to_string());
        }
        if signals.dependency_fanout >= 8 {
            codes.push("broad-dependency-fanout".to_string());
        }
        if signals.repo_file_count >= 250 {
            codes.push("large-repository".to_string());
        }
        if signals.strict_verification {
            codes.push("strict-verification".to_string());
        }
        return PlanningDecision {
            mode: PlanningMode::Deep,
            context_depth: "subsystem".to_string(),
            verification_depth: "full".to_string(),
            rationale: format!(
                "Selected DEEP planning due to complexity/risk factors ({}).",
                codes.join(", ")
            ),
            reason_codes: codes,
        };
    }

    if signals.requirement_count > 1 {
        codes.push("multi-requirement".to_string());
    }
    if signals.dependency_fanout > 2 {
        codes.push("dependency-fanout".to_string());
    }
    if signals.ambiguity_count == 1 {
        codes.push("single-ambiguity".to_string());
    }
    if codes.is_empty() {
        codes.push("standard-scoped-change".to_string());
    }

    PlanningDecision {
        mode: PlanningMode::Compact,
        context_depth: "dependency".to_string(),
        verification_depth: "impact".to_string(),
        rationale: format!(
            "Selected COMPACT planning for moderate multi-step work ({}).",
            codes.join(", ")
        ),
        reason_codes: codes,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn high_stakes_never_downgrades_to_direct() {
        let decision = select_planning_mode(&PlanningSignals {
            localized_single_file: true,
            security_sensitive: true,
            ..Default::default()
        });
        assert_eq!(decision.mode, PlanningMode::Deep);
        assert!(decision
            .reason_codes
            .contains(&"security-sensitive".to_string()));
    }

    #[test]
    fn repeated_failures_trigger_replan() {
        let decision = select_planning_mode(&PlanningSignals {
            repeated_failures: 2,
            ..Default::default()
        });
        assert_eq!(decision.mode, PlanningMode::Replan);
        assert!(decision.rationale.contains("REPLAN"));
    }
}

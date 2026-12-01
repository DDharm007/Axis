use thiserror::Error;

/// Canonical error type across AXIS crates.
#[derive(Debug, Error)]
pub enum AxisError {
    #[error("invalid lifecycle transition from {from} to {to}")]
    InvalidLifecycleTransition { from: String, to: String },

    #[error("invalid node state transition from {from} to {to}: {reason}")]
    InvalidNodeTransition {
        from: String,
        to: String,
        reason: String,
    },

    #[error("verification gate rejected node {node_id}: {reason}")]
    VerificationGateFailed { node_id: String, reason: String },

    #[error("stale evidence for node {node_id}: {reason}")]
    StaleEvidence { node_id: String, reason: String },

    #[error("prompt preservation invariant violated: {0}")]
    PromptPreservation(String),

    #[error("requirement coverage incomplete: {0}")]
    RequirementCoverage(String),

    #[error("graph invariant violation: {0}")]
    GraphInvariant(String),

    #[error("dependency cycle detected involving {0}")]
    CycleDetected(String),

    #[error("scope violation: path '{path}' is outside allowed scope")]
    ScopeViolation { path: String },

    #[error("forbidden scope violation: path '{path}' matches forbidden rule '{rule}'")]
    ForbiddenScopeViolation { path: String, rule: String },

    #[error("duplicate retry blocked for fingerprint {fingerprint}: {reason}")]
    DuplicateRetryBlocked { fingerprint: String, reason: String },

    #[error("retry budget exhausted for node {node_id} after {attempts} attempts")]
    RetryBudgetExhausted { node_id: String, attempts: u32 },

    #[error("security boundary violation: {0}")]
    SecurityViolation(String),

    #[error("record not found: {0}")]
    NotFound(String),

    #[error("configuration error: {0}")]
    Config(String),

    #[error("persistence error: {0}")]
    Persistence(String),

    #[error("serialization error: {0}")]
    Serialization(#[from] serde_json::Error),

    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),
}

pub type Result<T> = std::result::Result<T, AxisError>;

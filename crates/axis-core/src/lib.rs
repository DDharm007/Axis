//! Core domain primitives, lifecycle state machines, graph models, and trust boundaries for AXIS.

pub mod config;
pub mod error;
pub mod hash;
pub mod ids;
pub mod lifecycle;
pub mod model;
pub mod trust;
pub mod v2;
pub mod v2_1;

pub use config::{AxisConfig, BudgetProfile};
pub use error::{AxisError, Result};
pub use hash::{sha256_bytes, sha256_canonical, sha256_str, short_fingerprint, to_canonical_value};
pub use ids::{AgentId, CheckpointId, ContextId, EvidenceId, NodeId, ReqId, RunId, VerifId};
pub use lifecycle::{
    ExecutionMode, LifecyclePhase, NodeKind, NodeState, PlanningMode, TransitionPermit,
};
pub use model::{
    AmbiguityFlag, CheckpointRecord, ConflictItem, ContextItem, ContextKind, CoverageReport,
    EdgeRelation, EvidenceFreshness, EvidenceRecord, EvidenceVerdict, ExecutionNode,
    ExtractionKind, FailureCategory, FailureRecord, GraphDimension, GraphEdge, GraphMutationKind,
    GraphVersionRecord, PlanningDecision, PlanningSignals, PromptRecord, Requirement,
    RequirementCategory, RequirementPriority, RetryDelta, RunRecord, SourceSpan, UnifiedGraph,
    VerificationMethod, VerificationNode,
};
pub use trust::{TrustLevel, UntrustedData};
pub use v2::{
    ApplicationArchitecture, BreakpointSpec, BrowserVerificationReport, ComponentGroupSpec,
    DataEntitySpec, DefectSeverity, DesignContract, PageContract, PageDepthCheckReport,
    PromptIntelligenceProfile, RequirementClassification, RequirementDomainRole, RequirementOrigin,
    RouteSpec, VerificationDefect, VisualCheckReport,
};
pub use v2_1::{
    ComponentHierarchyItem, ComponentHierarchySpec, ComponentLayerKind, FrontendCategory,
    FrontendIntelligenceProfile, MeasuredPageVisualMetrics, PageQualityContract,
    RefinementIterationRecord, VisualCritiqueReport, VisualDimension, VisualFinding,
};

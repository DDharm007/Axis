use crate::ids::{CheckpointId, ContextId, EvidenceId, NodeId, ReqId, RunId, VerifId};
use crate::lifecycle::{ExecutionMode, LifecyclePhase, NodeKind, NodeState, PlanningMode};
use crate::v2::{
    ApplicationArchitecture, BrowserVerificationReport, DesignContract, PromptIntelligenceProfile,
};
use crate::v2_1::{
    ComponentHierarchySpec, FrontendIntelligenceProfile, PageQualityContract, VisualCritiqueReport,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Exact source span inside the preserved user prompt.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SourceSpan {
    pub start_byte: usize,
    pub end_byte: usize,
    pub start_line: usize,
    pub end_line: usize,
    pub excerpt: String,
}

/// Verbatim preserved original prompt record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PromptRecord {
    pub run_id: RunId,
    pub raw_text: String,
    pub sha256: String,
    pub source_label: String,
    pub captured_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RequirementCategory {
    Functional,
    NonFunctional,
    Constraint,
    Prohibition,
    ExpectedBehavior,
    AcceptanceCriterion,
    Delivery,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RequirementPriority {
    Must,
    Should,
    Preference,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ExtractionKind {
    Explicit,
    Implicit,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AmbiguityFlag {
    pub req_id: ReqId,
    pub reason: String,
    pub span: SourceSpan,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ConflictItem {
    pub left_req: ReqId,
    pub right_req: ReqId,
    pub reason: String,
}

/// Traceable requirement extracted from the user prompt.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Requirement {
    pub id: ReqId,
    pub title: String,
    pub text: String,
    pub category: RequirementCategory,
    pub priority: RequirementPriority,
    pub extraction: ExtractionKind,
    pub source_span: SourceSpan,
    pub depends_on: Vec<ReqId>,
    pub ambiguous: bool,
    pub ambiguity_reason: Option<String>,
    pub blocked: bool,
    pub block_reason: Option<String>,
    pub mapped_execution_nodes: Vec<NodeId>,
    pub mapped_verification_nodes: Vec<VerifId>,
}

/// Coverage audit report ensuring zero silent requirement drops.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CoverageReport {
    pub total_requirements: usize,
    pub mapped_requirements: usize,
    pub implemented_requirements: usize,
    pub verified_requirements: usize,
    pub unmapped_requirements: Vec<ReqId>,
    pub blocked_requirements: Vec<ReqId>,
    pub unverified_requirements: Vec<ReqId>,
    pub ambiguities: Vec<AmbiguityFlag>,
    pub conflicts: Vec<ConflictItem>,
}

/// The five interconnected graph dimensions in AXIS.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GraphDimension {
    Requirement,
    Dependency,
    Execution,
    Context,
    Verification,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ContextKind {
    File,
    Symbol,
    Module,
    TestFile,
    Config,
    Instruction,
    EntryPoint,
    ExistingImplementation,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContextItem {
    pub id: ContextId,
    pub kind: ContextKind,
    pub path: String,
    pub language: Option<String>,
    pub summary: String,
    pub content_sha256: Option<String>,
    pub linked_requirements: Vec<ReqId>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ExecutionNode {
    pub id: NodeId,
    pub kind: NodeKind,
    pub state: NodeState,
    pub title: String,
    pub description: String,
    pub req_ids: Vec<ReqId>,
    pub context_ids: Vec<ContextId>,
    pub verification_ids: Vec<VerifId>,
    pub allowed_scope: Vec<String>,
    pub forbidden_scope: Vec<String>,
    pub retry_count: u32,
    pub max_retries: u32,
    pub assigned_agent: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VerificationMethod {
    UnitTest,
    IntegrationTest,
    CompilerCheck,
    Linter,
    StaticAnalysis,
    BrowserFunctional,
    VisualAudit,
    DepthCheck,
    CustomCommand,
    StructuralInvariant,
    ManualAudit,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VerificationNode {
    pub id: VerifId,
    pub title: String,
    pub method: VerificationMethod,
    pub command_argv: Vec<String>,
    pub required: bool,
    pub req_ids: Vec<ReqId>,
    pub execution_node_ids: Vec<NodeId>,
    pub latest_evidence_id: Option<EvidenceId>,
    pub freshness: EvidenceFreshness,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EdgeRelation {
    DependsOn,
    DerivesFrom,
    Refines,
    ConflictsWith,
    ImplementedBy,
    RequiresContext,
    VerifiedBy,
    Blocks,
    SpawnedFrom,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GraphEdge {
    pub from: String,
    pub to: String,
    pub from_dimension: GraphDimension,
    pub to_dimension: GraphDimension,
    pub relation: EdgeRelation,
    pub rationale: String,
}

/// Complete serializable snapshot of all five interconnected graph dimensions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct UnifiedGraph {
    pub run_id: RunId,
    pub version: u32,
    pub created_at: DateTime<Utc>,
    pub requirements: BTreeMap<ReqId, Requirement>,
    pub execution_nodes: BTreeMap<NodeId, ExecutionNode>,
    pub context_items: BTreeMap<ContextId, ContextItem>,
    pub verification_nodes: BTreeMap<VerifId, VerificationNode>,
    pub edges: Vec<GraphEdge>,
    pub conflicts: Vec<ConflictItem>,
    pub ambiguities: Vec<AmbiguityFlag>,
    #[serde(default)]
    pub intelligence: Option<PromptIntelligenceProfile>,
    #[serde(default)]
    pub architecture: Option<ApplicationArchitecture>,
    #[serde(default)]
    pub design_contract: Option<DesignContract>,
    #[serde(default)]
    pub browser_verification: Option<BrowserVerificationReport>,
    #[serde(default)]
    pub frontend_intelligence: Option<FrontendIntelligenceProfile>,
    #[serde(default)]
    pub component_hierarchy: Option<ComponentHierarchySpec>,
    #[serde(default)]
    pub page_quality_contracts: Vec<PageQualityContract>,
    #[serde(default)]
    pub visual_critique: Option<VisualCritiqueReport>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum EvidenceVerdict {
    Pass,
    Fail,
    TimedOut,
    Interrupted,
    Unavailable,
    Stale,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum EvidenceFreshness {
    #[default]
    Missing,
    Fresh,
    Stale,
    Invalidated,
}

/// Persistent hash-linked verification evidence record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EvidenceRecord {
    pub id: EvidenceId,
    pub run_id: RunId,
    pub graph_version: u32,
    pub node_id: Option<NodeId>,
    pub req_ids: Vec<ReqId>,
    pub verif_id: VerifId,
    pub validator_id: String,
    pub command_argv: Vec<String>,
    pub verdict: EvidenceVerdict,
    pub exit_code: Option<i32>,
    pub timed_out: bool,
    pub duration_ms: u64,
    pub tree_snapshot_sha256: Option<String>,
    pub file_hashes: BTreeMap<String, String>,
    pub output_excerpt: String,
    pub failure_detail: Option<String>,
    pub recorded_at: DateTime<Utc>,
    pub freshness: EvidenceFreshness,
    pub prev_hash: Option<String>,
    pub record_hash: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FailureCategory {
    MissingDependency,
    TestFailure,
    CompileError,
    ScopeViolation,
    StaleEvidence,
    AmbiguousRequirement,
    EnvironmentBlocker,
    ValidatorTimeout,
    PermissionDenied,
    Unknown,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RetryDelta {
    pub changed_diagnosis: Option<String>,
    pub changed_context: Option<String>,
    pub changed_strategy: Option<String>,
    pub changed_parameters: Option<String>,
    pub changed_dependencies: Option<String>,
    pub changed_conditions: Option<String>,
}

impl RetryDelta {
    pub fn has_meaningful_change(&self) -> bool {
        [
            &self.changed_diagnosis,
            &self.changed_context,
            &self.changed_strategy,
            &self.changed_parameters,
            &self.changed_dependencies,
            &self.changed_conditions,
        ]
        .iter()
        .any(|field| field.as_deref().is_some_and(|s| !s.trim().is_empty()))
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FailureRecord {
    pub fingerprint: String,
    pub run_id: RunId,
    pub node_id: NodeId,
    pub attempt: u32,
    pub category: FailureCategory,
    pub action_summary: String,
    pub error_message: String,
    pub recorded_at: DateTime<Utc>,
    pub resolved: bool,
    pub retry_delta: Option<RetryDelta>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GraphMutationKind {
    AddPrerequisiteTask,
    InsertValidateNode,
    SplitTask,
    MarkBlocked,
    RequestHumanApproval,
    UpdateScope,
    InsertDynamicRecoveryTask,
    RewriteDependency,
    InvalidateStaleEvidence,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GraphVersionRecord {
    pub run_id: RunId,
    pub version: u32,
    pub previous_version: Option<u32>,
    pub mutation_kind: Option<GraphMutationKind>,
    pub reason: String,
    pub affected_nodes: Vec<NodeId>,
    pub affected_requirements: Vec<ReqId>,
    pub graph_sha256: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CheckpointRecord {
    pub id: CheckpointId,
    pub run_id: RunId,
    pub phase: LifecyclePhase,
    pub graph_version: u32,
    pub active_node_id: Option<NodeId>,
    pub tree_snapshot_sha256: Option<String>,
    pub summary: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RunRecord {
    pub id: RunId,
    pub repo_root: String,
    pub phase: LifecyclePhase,
    pub mode: ExecutionMode,
    pub planning_mode: PlanningMode,
    pub planning_rationale: String,
    pub current_graph_version: u32,
    pub prompt_sha256: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// Structured signals driving adaptive planning mode selection.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlanningSignals {
    pub requirement_count: usize,
    pub ambiguity_count: usize,
    pub conflict_count: usize,
    pub repo_file_count: usize,
    pub dependency_fanout: usize,
    pub security_sensitive: bool,
    pub destructive_risk: bool,
    pub architectural_impact: bool,
    pub strict_verification: bool,
    pub repeated_failures: u32,
    pub assumptions_invalidated: bool,
    pub scope_expanded: bool,
    pub read_only: bool,
    pub localized_single_file: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlanningDecision {
    pub mode: PlanningMode,
    pub context_depth: String,
    pub verification_depth: String,
    pub reason_codes: Vec<String>,
    pub rationale: String,
}

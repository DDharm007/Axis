use crate::ids::ReqId;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Epistemic provenance distinguishing what the user asked for from AXIS inferences.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RequirementOrigin {
    /// Directly stated in the user's prompt.
    Explicit,
    /// Strongly implied engineering requirement (e.g., persistence integrity, form validation, accessibility).
    StronglyImplied,
    /// Sensible revisable architectural/UI decision inferred by AXIS.
    InferredDecision,
    /// Optional domain enhancement justified only when scope permits.
    OptionalEnhancement,
    /// Underspecified request clause requiring clarification or explicit approval.
    UnresolvedAmbiguity,
}

/// Functional/architectural role of a requirement in AXIS V2.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RequirementDomainRole {
    Objective,
    Capability,
    DataEntity,
    EntityRelationship,
    Workflow,
    Navigation,
    PageSpec,
    ComponentSpec,
    StatePersistence,
    ValidationError,
    ResponsiveA11y,
    Security,
    AcceptanceCriterion,
    Delivery,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RequirementClassification {
    pub req_id: ReqId,
    pub origin: RequirementOrigin,
    pub role: RequirementDomainRole,
    pub revisable: bool,
    pub rationale: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DataEntitySpec {
    pub name: String,
    pub fields: Vec<String>,
    pub relationships: Vec<String>,
}

/// Structured prompt intelligence extracted from a raw request without modifying user intent.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PromptIntelligenceProfile {
    pub primary_objective: String,
    pub application_category: String,
    pub target_audience: String,
    pub business_domain: String,
    pub entities: Vec<DataEntitySpec>,
    pub workflows: Vec<String>,
    pub classifications: BTreeMap<ReqId, RequirementClassification>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RouteSpec {
    pub path: String,
    pub title: String,
    pub purpose: String,
    pub linked_requirements: Vec<ReqId>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ComponentGroupSpec {
    pub name: String,
    pub responsibility: String,
    pub shared: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BreakpointSpec {
    pub label: String,
    pub width_px: u32,
    pub height_px: u32,
    pub layout_behavior: String,
}

/// Connected application architecture synthesized before code generation.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ApplicationArchitecture {
    pub shell_pattern: String,
    pub navigation_model: String,
    pub routes: Vec<RouteSpec>,
    pub shared_layouts: Vec<String>,
    pub component_hierarchy: Vec<ComponentGroupSpec>,
    pub data_model: Vec<DataEntitySpec>,
    pub state_model: String,
    pub persistence_strategy: String,
    pub design_tokens: BTreeMap<String, String>,
    pub breakpoints: Vec<BreakpointSpec>,
    pub validation_rules: Vec<String>,
    pub testing_strategy: Vec<String>,
}

/// Depth and interaction contract for a specific page/view.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PageContract {
    pub id: String,
    pub name: String,
    pub route: String,
    pub purpose: String,
    pub primary_content: Vec<String>,
    pub important_interactions: Vec<String>,
    pub required_controls: Vec<String>,
    pub empty_and_error_states: Vec<String>,
    pub visual_criteria: Vec<String>,
    pub interaction_criteria: Vec<String>,
    pub linked_requirements: Vec<ReqId>,
}

/// Explicit UI and design contract derived from the product domain.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DesignContract {
    pub application_personality: String,
    pub visual_hierarchy: String,
    pub navigation_structure: String,
    pub page_density: String,
    pub information_architecture: String,
    pub data_visualization_strategy: String,
    pub interaction_patterns: Vec<String>,
    pub pages: Vec<PageContract>,
    pub shared_components: Vec<String>,
    pub responsive_requirements: Vec<String>,
    pub accessibility_expectations: Vec<String>,
    pub inferred_decisions: Vec<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DefectSeverity {
    Critical,
    Major,
    Minor,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VerificationDefect {
    pub severity: DefectSeverity,
    pub page_or_area: String,
    pub description: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PageDepthCheckReport {
    pub page_id: String,
    pub route: String,
    pub route_exists: bool,
    pub has_meaningful_content: bool,
    pub text_length: usize,
    pub interactive_controls: usize,
    pub horizontal_overflow_px: i64,
    pub chart_count: usize,
    pub passed: bool,
    pub notes: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VisualCheckReport {
    pub viewport_label: String,
    pub width_px: u32,
    pub height_px: u32,
    pub screenshot_path: String,
    pub horizontal_overflow_px: i64,
    pub console_error_count: usize,
    pub failed_asset_count: usize,
    pub broken_image_count: usize,
    pub passed: bool,
}

/// Independent browser + visual verification report persisted in the graph/evidence store.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BrowserVerificationReport {
    pub url: String,
    pub tree_snapshot_sha256: Option<String>,
    pub pages_checked: Vec<PageDepthCheckReport>,
    pub viewport_checks: Vec<VisualCheckReport>,
    pub console_errors: Vec<String>,
    pub network_failures: Vec<String>,
    pub defects: Vec<VerificationDefect>,
    pub critical_defects: usize,
    pub major_defects: usize,
    pub passed: bool,
}

#[cfg(test)]
mod tests {
    use crate::ids::RunId;
    use crate::model::UnifiedGraph;

    #[test]
    fn v1_graph_json_deserializes_with_default_v2_fields() {
        let v1_json = serde_json::json!({
            "run_id": RunId::new("RUN-V1"),
            "version": 1,
            "created_at": "2026-12-01T00:00:00Z",
            "requirements": {},
            "execution_nodes": {},
            "context_items": {},
            "verification_nodes": {},
            "edges": [],
            "conflicts": [],
            "ambiguities": []
        });
        let graph: UnifiedGraph = serde_json::from_value(v1_json).unwrap();
        assert!(graph.intelligence.is_none());
        assert!(graph.architecture.is_none());
        assert!(graph.design_contract.is_none());
        assert!(graph.browser_verification.is_none());
    }
}

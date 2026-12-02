//! V2.1 domain models for frontend intelligence, component hierarchy,
//! 12-point page quality contracts, measured visual telemetry, and bounded refinement loops.

use crate::ids::{NodeId, ReqId};
use crate::v2::DefectSeverity;
use serde::{Deserialize, Serialize};

/// Product category inferred from prompt context for non-generic frontend planning.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FrontendCategory {
    EngineeringOps,
    AnalyticsBi,
    DeveloperTool,
    MarketplaceCommerce,
    CrmWorkflow,
    PortfolioEditorial,
    GenericWebApp,
    NonUiSystem,
}

/// Opinionated product & frontend design strategy derived before planning execution tasks.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FrontendIntelligenceProfile {
    pub category: FrontendCategory,
    pub product_summary: String,
    pub target_audience: String,
    pub personality_traits: Vec<String>,
    pub visual_direction: String,
    pub typography_strategy: String,
    pub color_system_rationale: String,
    pub surface_hierarchy: Vec<String>,
    pub spacing_and_radius_scale: String,
    pub navigation_architecture: String,
    pub component_language: String,
    pub chart_idiom_strategy: Vec<String>,
    pub responsive_a11y_rules: Vec<String>,
}

/// Ordered frontend component engineering layer.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ComponentLayerKind {
    DesignTokens,
    AppShell,
    Navigation,
    LayoutContainer,
    SharedPrimitive,
    ChartVisualization,
    DataDisplay,
    FormAndDialog,
    FilterAndSearch,
    DomainFeature,
}

/// Single component group inside the dependency-ordered component hierarchy.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ComponentHierarchyItem {
    pub id: String,
    pub name: String,
    pub layer: ComponentLayerKind,
    pub responsibility: String,
    pub depends_on_components: Vec<String>,
    pub linked_pages: Vec<String>,
    pub target_files: Vec<String>,
    pub prohibited_antipatterns: Vec<String>,
}

/// Ordered specification of design tokens, shared shell, primitives, charts, and domain UI blocks.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ComponentHierarchySpec {
    pub design_token_files: Vec<String>,
    pub layers_ordered: Vec<ComponentHierarchyItem>,
}

/// 12-dimension quality contract for an individual application route/page.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PageQualityContract {
    pub page_id: String,
    pub route: String,
    pub title: String,
    pub purpose: String,
    pub required_information: Vec<String>,
    pub primary_action: String,
    pub secondary_actions: Vec<String>,
    pub layout_expectations: String,
    pub visual_hierarchy: String,
    pub component_requirements: Vec<String>,
    pub data_density: String,
    pub interaction_behavior: Vec<String>,
    pub responsive_behavior: Vec<String>,
    pub accessibility_requirements: Vec<String>,
    pub acceptance_conditions: Vec<String>,
    pub linked_requirements: Vec<ReqId>,
    pub implementation_node_id: Option<NodeId>,
    pub verification_node_id: Option<NodeId>,
}

/// The 12 explicit visual evaluation dimensions inspected across rendered screenshots and DOM styles.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VisualDimension {
    VisualHierarchy,
    InformationArchitecture,
    Typography,
    Spacing,
    Composition,
    ContentDensity,
    ComponentConsistency,
    InteractionClarity,
    DataVisualization,
    ResponsiveQuality,
    Accessibility,
    Completeness,
}

impl VisualDimension {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::VisualHierarchy => "visual_hierarchy",
            Self::InformationArchitecture => "information_architecture",
            Self::Typography => "typography",
            Self::Spacing => "spacing",
            Self::Composition => "composition",
            Self::ContentDensity => "content_density",
            Self::ComponentConsistency => "component_consistency",
            Self::InteractionClarity => "interaction_clarity",
            Self::DataVisualization => "data_visualization",
            Self::ResponsiveQuality => "responsive_quality",
            Self::Accessibility => "accessibility",
            Self::Completeness => "completeness",
        }
    }
}

/// Measured browser DOM/CSS visual telemetry for a concrete route + viewport (no fabricated scores).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MeasuredPageVisualMetrics {
    pub route: String,
    pub viewport_label: String,
    pub width_px: u32,
    pub height_px: u32,
    pub screenshot_path: String,
    /// Computed primary heading size in tenths of a pixel (e.g., 240 = 24.0px).
    pub heading_px_x10: u32,
    /// Computed body font size in tenths of a pixel (e.g., 140 = 14.0px).
    pub body_px_x10: u32,
    /// Computed heading/body scale ratio * 100 (e.g., 171 = 1.71x).
    pub heading_body_ratio_x100: u32,
    /// Lowest observed WCAG relative luminance contrast ratio * 100 across sampled visible text.
    pub min_text_contrast_x100: u32,
    pub low_contrast_element_count: usize,
    pub clipped_text_element_count: usize,
    pub horizontal_overflow_px: i64,
    pub card_embedded_select_count: usize,
    pub primary_cta_count: usize,
    pub svg_chart_count: usize,
    pub svg_rect_count: usize,
    pub svg_path_polyline_circle_count: usize,
    pub interactive_control_count: usize,
    pub text_length: usize,
    pub broken_image_count: usize,
    pub console_error_count: usize,
    pub network_failure_count: usize,
}

/// Concrete visual/UX finding grounded in measured observation and tied to a corrective task if unresolved.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VisualFinding {
    pub id: String,
    pub dimension: VisualDimension,
    pub severity: DefectSeverity,
    pub route: String,
    pub viewport: String,
    pub selector_or_area: String,
    pub observation: String,
    pub fix_guidance: String,
    pub corrective_node_id: Option<NodeId>,
    pub resolved: bool,
}

/// Preserved history record of a single capture-inspect-critique iteration.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RefinementIterationRecord {
    pub iteration: u32,
    pub tree_snapshot_sha256: Option<String>,
    pub screenshot_dir: String,
    pub captured_screenshots: Vec<String>,
    pub critical_count: usize,
    pub major_count: usize,
    pub minor_count: usize,
    pub findings_opened: Vec<String>,
    pub findings_resolved: Vec<String>,
    pub spawned_corrective_nodes: Vec<NodeId>,
    pub passed: bool,
}

/// Full visual critique and bounded refinement ledger persisted inside `UnifiedGraph`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VisualCritiqueReport {
    pub url: String,
    pub max_iterations: u32,
    pub current_iteration: u32,
    pub page_metrics: Vec<MeasuredPageVisualMetrics>,
    pub findings: Vec<VisualFinding>,
    pub iterations: Vec<RefinementIterationRecord>,
    pub unresolved_critical: usize,
    pub unresolved_major: usize,
    pub passed: bool,
}

#[cfg(test)]
mod tests {
    use crate::ids::RunId;
    use crate::model::UnifiedGraph;

    #[test]
    fn v2_graph_json_deserializes_with_default_v2_1_fields() {
        let legacy_json = serde_json::json!({
            "run_id": RunId::new("RUN-V2"),
            "version": 2,
            "created_at": "2026-12-01T00:00:00Z",
            "requirements": {},
            "execution_nodes": {},
            "context_items": {},
            "verification_nodes": {},
            "edges": [],
            "conflicts": [],
            "ambiguities": []
        });
        let graph: UnifiedGraph = serde_json::from_value(legacy_json).unwrap();
        assert!(graph.frontend_intelligence.is_none());
        assert!(graph.component_hierarchy.is_none());
        assert!(graph.page_quality_contracts.is_empty());
        assert!(graph.visual_critique.is_none());
    }
}

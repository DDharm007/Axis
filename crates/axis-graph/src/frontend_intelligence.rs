//! V2.1 domain-adaptive frontend intelligence, dependency-ordered component hierarchy,
//! and 12-dimension PageQualityContract synthesis.

use axis_core::{
    ComponentHierarchyItem, ComponentHierarchySpec, ComponentLayerKind, DesignContract,
    FrontendCategory, FrontendIntelligenceProfile, PageContract, PageQualityContract,
    PromptIntelligenceProfile,
};
use axis_repo::RepositoryProfile;
use axis_requirements::PromptAnalysis;

/// Synthesize domain-adaptive `FrontendIntelligenceProfile`, `ComponentHierarchySpec`,
/// and 12-field `PageQualityContract` entries for UI applications.
pub fn synthesize_frontend_v2_1(
    analysis: &PromptAnalysis,
    intel: &PromptIntelligenceProfile,
    design: &DesignContract,
    repo: &RepositoryProfile,
) -> (
    FrontendIntelligenceProfile,
    ComponentHierarchySpec,
    Vec<PageQualityContract>,
) {
    let lower = analysis.prompt.raw_text.to_ascii_lowercase();
    let has_web_repo = repo
        .languages
        .keys()
        .any(|l| l == "typescript" || l == "javascript" || l == "html" || l == "css");
    let is_ui = !design.pages.is_empty()
        || has_web_repo
        || lower.contains("react")
        || lower.contains("vite")
        || lower.contains("web application")
        || lower.contains("frontend")
        || lower.contains("dashboard");

    let category = if !is_ui {
        FrontendCategory::NonUiSystem
    } else {
        detect_frontend_category(&lower)
    };

    let profile = build_frontend_profile(category, &lower, intel, design.pages.len());
    let component_hierarchy = if category == FrontendCategory::NonUiSystem {
        ComponentHierarchySpec {
            design_token_files: Vec::new(),
            layers_ordered: Vec::new(),
        }
    } else {
        build_component_hierarchy(category, &design.pages)
    };
    let page_contracts = design
        .pages
        .iter()
        .map(|p| build_page_quality_contract(category, p))
        .collect();

    (profile, component_hierarchy, page_contracts)
}

pub fn detect_frontend_category(lower: &str) -> FrontendCategory {
    if lower.contains("kanban")
        || lower.contains("sprint")
        || lower.contains("cycle")
        || lower.contains("roadmap")
        || lower.contains("workload")
        || lower.contains("command center")
        || (lower.contains("project") && lower.contains("task") && lower.contains("team"))
    {
        FrontendCategory::EngineeringOps
    } else if lower.contains("analytics")
        || lower.contains("funnel")
        || lower.contains("cohort")
        || lower.contains("retention")
        || lower.contains("telemetry")
    {
        FrontendCategory::AnalyticsBi
    } else if lower.contains("debugger")
        || lower.contains("trace")
        || lower.contains("inspector")
        || lower.contains("api explorer")
        || lower.contains("logs")
        || lower.contains("developer tool")
    {
        FrontendCategory::DeveloperTool
    } else if lower.contains("marketplace")
        || lower.contains("checkout")
        || lower.contains("cart")
        || lower.contains("storefront")
        || lower.contains("catalog")
    {
        FrontendCategory::MarketplaceCommerce
    } else if lower.contains("crm")
        || lower.contains("deals")
        || lower.contains("leads")
        || lower.contains("support ticket")
    {
        FrontendCategory::CrmWorkflow
    } else if lower.contains("portfolio")
        || lower.contains("editorial")
        || lower.contains("case study")
        || lower.contains("gallery")
    {
        FrontendCategory::PortfolioEditorial
    } else {
        FrontendCategory::GenericWebApp
    }
}

fn build_frontend_profile(
    category: FrontendCategory,
    _lower: &str,
    intel: &PromptIntelligenceProfile,
    page_count: usize,
) -> FrontendIntelligenceProfile {
    match category {
        FrontendCategory::EngineeringOps => FrontendIntelligenceProfile {
            category,
            product_summary: format!(
                "{} — multi-view engineering delivery and capacity cockpit ({} routes, {} entities)",
                intel.primary_objective,
                page_count,
                intel.entities.len()
            ),
            target_audience: "Engineering leads, product managers, and individual contributors executing fast operational triage and sprint planning".into(),
            personality_traits: vec![
                "Precision Linear/Raycast clarity".into(),
                "Calm high-contrast focal hierarchy".into(),
                "Keyboard-first productivity without chrome noise".into(),
            ],
            visual_direction: "Deep obsidian/slate surface ladder (#0b0f17 -> #111827 -> #161f31) OR crisp light surface contrast, with Cobalt-Indigo (#6366f1) reserved strictly for primary actions and active state indicators".into(),
            typography_strategy: "Sans UI hierarchy (Inter/Plus Jakarta/system-ui) with H1/H2 >= 1.6x body scale, tight tracking (-0.02em) on headlines, and font-variant-numeric: tabular-nums across all KPI metrics, estimates, and timestamps".into(),
            color_system_rationale: "Strict semantic restraint: neutral borders and subtle tinted surfaces carry structure; Emerald (#10b981), Amber (#f59e0b), and Coral (#ef4444) signal project health/priority only—never decorative rainbow noise".into(),
            surface_hierarchy: vec![
                "L0 App Canvas (--bg-canvas)".into(),
                "L1 Primary Navigation & Sticky Topbar (--bg-shell)".into(),
                "L2 Content Panels & Hero Operational Banner (--bg-surface)".into(),
                "L3 Interactive Elevated Cards & Hover States (--bg-elevated)".into(),
                "L4 Modal / Slide-over Drawer / Command Palette (--bg-overlay)".into(),
            ],
            spacing_and_radius_scale: "4px base rhythm (12px inner card gap, 16-20px panel padding, 24px section gap), crisp 12-16px card corners, 8px control radius".into(),
            navigation_architecture: "Grouped left navigation rail (Overview, Delivery, Insights, Administration) collapsing cleanly to mobile drawer at <=768px, paired with utility topbar (Workspace switcher, Cmd/Ctrl+K Palette, Notification bell, single Primary '+ New Task' CTA)".into(),
            component_language: "Clean pill badges, micro-progress indicators, draggable task cards that delegate editing to slide-over drawers instead of embedding raw <select> controls on card faces".into(),
            chart_idiom_strategy: vec![
                "Sparkline polylines embedded in KPI cards for velocity trend at a glance".into(),
                "Interactive SVG Trend/Burndown area+line chart with gradient fill and hover inspection".into(),
                "SVG Status Donut chart with legend + percentage breakdown".into(),
                "Grouped/stacked comparison SVG bars for priority, assignee workload, and project progress".into(),
            ],
            responsive_a11y_rules: vec![
                "Zero horizontal document overflow across 1440x1000, 768x1024, and 390x844 on every route".into(),
                "Text contrast >= 4.5:1 on body copy and >= 3.0:1 on muted labels/icons".into(),
                "Every modal, command palette, and drawer supports Escape dismissal and accessible ARIA labels".into(),
            ],
        },
        FrontendCategory::AnalyticsBi => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Analysts and decision-makers slicing KPIs, funnels, and cohorts".into(),
            personality_traits: vec![
                "Editorial telemetry clarity".into(),
                "Scannable tabular deltas".into(),
                "Multi-chart cross-filtering without visual clutter".into(),
            ],
            visual_direction: "High-contrast slate canvas with cyan/emerald delta cues and spacious chart frames".into(),
            typography_strategy: "Tabular numerals on all metrics and axes; >= 1.65x H1-to-body hierarchy".into(),
            color_system_rationale: "Categorical palette capped at 5 distinguishable hues; green/red reserved strictly for positive/negative period deltas".into(),
            surface_hierarchy: vec![
                "Canvas -> Filter Ribbon -> KPI Strip -> Multi-Series Analytical Panels -> Drilldown Drawer".into(),
            ],
            spacing_and_radius_scale: "16px analytical grid gutters, 12px card radii, generous internal chart margins".into(),
            navigation_architecture: "Compact rail + sticky global date/segment filter ribbon".into(),
            component_language: "Metric comparison cards, hoverable legend chips, sortable drilldown tables".into(),
            chart_idiom_strategy: vec![
                "Dual-axis / area trendlines with interactive point markers".into(),
                "Donut / radial composition breakdown".into(),
                "Cohort / funnel bars with conversion deltas".into(),
            ],
            responsive_a11y_rules: vec![
                "Tables wrap inside horizontal scroll containers without pushing viewport width".into(),
                "All SVG charts include role='img', descriptive aria-label, and text alternatives".into(),
            ],
        },
        FrontendCategory::DeveloperTool => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Software engineers inspecting traces, schemas, endpoints, and build pipelines".into(),
            personality_traits: vec![
                "Terminal-sharp precision".into(),
                "Split-pane inspection depth".into(),
                "High legibility monospace tokens".into(),
            ],
            visual_direction: "Dark-first graphite surface tokens with electric blue/emerald status indicators".into(),
            typography_strategy: "UI Sans + JetBrains Mono / Consolas for IDs, payloads, latency numbers, and CLI commands".into(),
            color_system_rationale: "Low-glare charcoal canvas with crisp hairline 1px borders separating panes".into(),
            surface_hierarchy: vec![
                "Workspace Rail -> Split Inspector List -> Code/JSON Detail Pane -> Bottom Diagnostic Drawer".into(),
            ],
            spacing_and_radius_scale: "Compact 6-8px control radii and crisp hairline dividers".into(),
            navigation_architecture: "Collapsible icon/label rail + persistent Cmd/Ctrl+K action jumper".into(),
            component_language: "Filter chips, copyable code blocks, inline status dots, split panes".into(),
            chart_idiom_strategy: vec![
                "Latency percentile sparklines and step/line throughput series".into(),
                "Stacked status breakdown bars".into(),
            ],
            responsive_a11y_rules: vec![
                "Split panes stack vertically on <= 768px with zero text clipping".into(),
                "Keyboard shortcuts work smoothly without trapping focus".into(),
            ],
        },
        FrontendCategory::MarketplaceCommerce => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Shoppers browsing catalogs, comparing items, and completing checkout cleanly".into(),
            personality_traits: vec![
                "Editorial clarity".into(),
                "Unmistakable primary purchase CTA".into(),
                "Effortless price and availability scannability".into(),
            ],
            visual_direction: "Warm crisp canvas with sharp imagery frames and clear single-CTA conversion flow".into(),
            typography_strategy: "Expressive display headings >= 1.75x body size, clear tabular price alignment".into(),
            color_system_rationale: "Neutral product canvas letting item media breathe, with one strong accent color for Add/Checkout".into(),
            surface_hierarchy: vec![
                "Store Header -> Category Filter Rail -> Clean Media Cards -> Slide-Over Cart Drawer".into(),
            ],
            spacing_and_radius_scale: "20-24px grid rhythm, 14px imagery corners, generous clickable targets (>=40px)".into(),
            navigation_architecture: "Sticky top category nav + search + persistent cart trigger".into(),
            component_language: "Clean media cards (title, price, rating, single primary action), facet drawer".into(),
            chart_idiom_strategy: vec!["Order history or price trend sparklines only where applicable".into()],
            responsive_a11y_rules: vec![
                "Facet sidebar collapses cleanly to modal filter sheet on mobile 390px".into(),
                "All images specify aspect ratios and alt descriptions".into(),
            ],
        },
        FrontendCategory::CrmWorkflow => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Account and customer-success operators managing pipelines, leads, and SLAs".into(),
            personality_traits: vec![
                "Calm pipeline readability".into(),
                "Fast stage triage".into(),
                "Clear revenue and SLA signals".into(),
            ],
            visual_direction: "Clean high-legibility surfaces with clear deal-stage lanes and subtle risk indicators".into(),
            typography_strategy: "Clear hierarchical customer titles paired with tabular currency & date metrics".into(),
            color_system_rationale: "Stage badges use calm tinted pills; SLA breach indicators use high-contrast coral".into(),
            surface_hierarchy: vec![
                "Navigation Rail -> Pipeline Header -> Stage Columns / Contact Grid -> Activity & Note Drawer".into(),
            ],
            spacing_and_radius_scale: "12px card padding, 16px column gap, rounded 10px deal cards".into(),
            navigation_architecture: "Left workspace rail + saved segment filter bar".into(),
            component_language: "Scannable deal cards opening full timeline drawer on click (no raw card selects)".into(),
            chart_idiom_strategy: vec![
                "Weighted funnel chart and period revenue trendline".into(),
                "Donut breakdown by stage/owner".into(),
            ],
            responsive_a11y_rules: vec![
                "Kanban horizontal lane container scrolls independently without overflowing body width".into(),
                "Form controls include accessible labels and clear validation errors".into(),
            ],
        },
        FrontendCategory::PortfolioEditorial => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Visitors evaluating case studies, narrative craft, and visual work".into(),
            personality_traits: vec![
                "Authoritative editorial typography".into(),
                "Generous negative space".into(),
                "Focused narrative pacing".into(),
            ],
            visual_direction: "Gallery-clean surface rhythm with bold typographic contrast and uncluttered media framing".into(),
            typography_strategy: "Display H1 >= 2.0x body copy with comfortable 1.6 line height".into(),
            color_system_rationale: "Minimal monochrome palette with one refined highlight accent".into(),
            surface_hierarchy: vec!["Editorial Header -> Hero Statement -> Featured Showcase Grid -> Detail View".into()],
            spacing_and_radius_scale: "32-48px vertical section cadence".into(),
            navigation_architecture: "Minimalist top bar + responsive mobile sheet".into(),
            component_language: "Clean showcase frames, metadata tags, crisp action links".into(),
            chart_idiom_strategy: vec!["Minimal timeline or impact metric callouts".into()],
            responsive_a11y_rules: vec![
                "Readable line measure (60-75ch) and keyboard-accessible links".into(),
            ],
        },
        FrontendCategory::GenericWebApp => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Primary application users completing multi-step workflows cleanly".into(),
            personality_traits: vec![
                "Clean hierarchy".into(),
                "Consistent token-driven components".into(),
                "Responsive clarity".into(),
            ],
            visual_direction: "Cohesive surface hierarchy separating canvas, navigation, panels, and overlays".into(),
            typography_strategy: "Distinct H1/H2/body scale >= 1.5x with readable line heights".into(),
            color_system_rationale: "Single high-emphasis primary CTA color paired with semantic state colors".into(),
            surface_hierarchy: vec!["Canvas -> Shell -> Content Panels -> Elevated Cards -> Modals".into()],
            spacing_and_radius_scale: "4px base rhythm, consistent borders and padding".into(),
            navigation_architecture: "Structured navigation shell + mobile menu toggle".into(),
            component_language: "Reusable buttons, badges, cards, tables, modals, empty/error states".into(),
            chart_idiom_strategy: vec!["Appropriate SVG trend, radial, and bar visualizations backed by real data".into()],
            responsive_a11y_rules: vec![
                "Zero overflow at 1440px, 768px, 390px and accessible labels across all controls".into(),
            ],
        },
        FrontendCategory::NonUiSystem => FrontendIntelligenceProfile {
            category,
            product_summary: intel.primary_objective.clone(),
            target_audience: "Developers / API consumers".into(),
            personality_traits: vec!["Deterministic API/CLI behavior".into()],
            visual_direction: "Non-UI system architecture".into(),
            typography_strategy: "N/A".into(),
            color_system_rationale: "N/A".into(),
            surface_hierarchy: Vec::new(),
            spacing_and_radius_scale: "N/A".into(),
            navigation_architecture: "CLI/API".into(),
            component_language: "Typed domain modules".into(),
            chart_idiom_strategy: Vec::new(),
            responsive_a11y_rules: Vec::new(),
        },
    }
}

fn build_component_hierarchy(
    category: FrontendCategory,
    pages: &[PageContract],
) -> ComponentHierarchySpec {
    let page_routes: Vec<String> = pages.iter().map(|p| p.route.clone()).collect();
    let multi_idiom_charts = match category {
        FrontendCategory::EngineeringOps
        | FrontendCategory::AnalyticsBi
        | FrontendCategory::DeveloperTool
        | FrontendCategory::CrmWorkflow => {
            "Implement distinct SVG chart idioms: Sparkline (<polyline>), Trend/Burndown Area Chart (area <polygon>/<path> + dashed ideal line + interactive hover tooltip), Status Donut Chart (<circle> stroke-dasharray + legend), and Grouped/Comparison Bar Chart (<rect>) with zero overlapping axis labels"
        }
        _ => "Implement responsive accessible SVG charts suited to real domain data without duplicating one bar shape across every panel",
    };

    ComponentHierarchySpec {
        design_token_files: vec![
            "src/styles/tokens.css".into(),
            "src/index.css".into(),
        ],
        layers_ordered: vec![
            ComponentHierarchyItem {
                id: "COMP-TOKENS".into(),
                name: "Design System Tokens & Surface Elevation".into(),
                layer: ComponentLayerKind::DesignTokens,
                responsibility: "Define canvas, shell, surface, elevated card, border, ink, accent, semantic status tokens (light & dark themes), tabular numeral helpers, and clean typographic scale (H1 >= 1.6x body)".into(),
                depends_on_components: Vec::new(),
                linked_pages: page_routes.clone(),
                target_files: vec!["src/styles/tokens.css".into(), "src/index.css".into()],
                prohibited_antipatterns: vec![
                    "Avoid flat single-tone white boxes without border/surface contrast".into(),
                    "Avoid low-contrast muted text below 4.5:1 on body or 3.0:1 on secondary labels".into(),
                    "Avoid mixing ad-hoc inline styles for typography and button styling across pages".into(),
                ],
            },
            ComponentHierarchyItem {
                id: "COMP-SHELL".into(),
                name: "Application Shell, Navigation Rail & Global Topbar".into(),
                layer: ComponentLayerKind::AppShell,
                responsibility: "Provide persistent collapsible desktop sidebar (grouped navigation links, workspace switcher), sticky contextual utility topbar (global search/Cmd+K trigger, notification bell + unread badge, single Primary Create CTA), and slide-over mobile navigation drawer at <= 768px".into(),
                depends_on_components: vec!["COMP-TOKENS".into()],
                linked_pages: page_routes.clone(),
                target_files: vec!["src/components/layout/AppShell.tsx".into()],
                prohibited_antipatterns: vec![
                    "Do not allow sidebar nav or topbar buttons to cause horizontal page overflow on 768px or 390px viewports".into(),
                    "Do not render duplicate high-emphasis solid primary buttons in the same header row".into(),
                ],
            },
            ComponentHierarchyItem {
                id: "COMP-PRIMITIVES".into(),
                name: "Shared UI Primitives, Hero Header, Modals & Confirmations".into(),
                layer: ComponentLayerKind::SharedPrimitive,
                responsibility: "Provide reusable Button (distinct Primary solid CTA vs Secondary/Ghost controls), Badge/PriorityPill, MetricTile, Modal/SlideOverDrawer (Escape-closable, role=dialog), ConfirmDialog (role=alertdialog), and actionable EmptyState".into(),
                depends_on_components: vec!["COMP-TOKENS".into()],
                linked_pages: page_routes.clone(),
                target_files: vec!["src/components/ui/Primitives.tsx".into()],
                prohibited_antipatterns: vec![
                    "Never use window.confirm() or window.alert() for destructive flows".into(),
                    "Never truncate primary headings or KPI numbers silently via broken overflow".into(),
                ],
            },
            ComponentHierarchyItem {
                id: "COMP-CHARTS".into(),
                name: "Interactive Multi-Idiom SVG Data Visualizations".into(),
                layer: ComponentLayerKind::ChartVisualization,
                responsibility: multi_idiom_charts.into(),
                depends_on_components: vec!["COMP-PRIMITIVES".into()],
                linked_pages: page_routes
                    .iter()
                    .filter(|r| matches!(r.as_str(), "/" | "/analytics" | "/team" | "/projects/:id"))
                    .cloned()
                    .collect(),
                target_files: vec!["src/components/charts/Charts.tsx".into()],
                prohibited_antipatterns: vec![
                    "NEVER render only flat horizontal/vertical <rect> bar charts across Command Center and Analytics".into(),
                    "Every SVG visualization must include role='img'/aria-label and clean axis/legend alignment with zero label overlap".into(),
                ],
            },
            ComponentHierarchyItem {
                id: "COMP-CARDS-TABLES".into(),
                name: "Clean Kanban Cards, Task Tables & Detail Drawer".into(),
                layer: ComponentLayerKind::DataDisplay,
                responsibility: "Render scannable cards (ID, priority pill, title, project/tags, assignee avatar, subtask indicator, story points) that open a rich Slide-Over Detail Drawer for editing status/priority/subtasks/comments cleanly, alongside sortable horizontal-scroll-safe tables".into(),
                depends_on_components: vec!["COMP-PRIMITIVES".into(), "COMP-SHELL".into()],
                linked_pages: page_routes.clone(),
                target_files: vec![
                    "src/components/tasks/".into(),
                    "src/components/drawers/".into(),
                ],
                prohibited_antipatterns: vec![
                    "CRITICAL: Do NOT embed raw <select> dropdowns directly inside Kanban cards or workload queue cards — use clean status pills/chips and handle edits in the task detail drawer or compact context popover".into(),
                    "Avoid multi-line broken wrapping or cramped icon overlap on mobile table rows".into(),
                ],
            },
            ComponentHierarchyItem {
                id: "COMP-FORMS-FILTERS".into(),
                name: "Unified Filter Bar, Search & Accessible Creation Forms".into(),
                layer: ComponentLayerKind::FilterAndSearch,
                responsibility: "Unified search input, facet dropdowns with clear Reset trigger, accessible htmlFor/aria-label bindings, and inline validation feedback on blank required fields".into(),
                depends_on_components: vec!["COMP-PRIMITIVES".into()],
                linked_pages: page_routes,
                target_files: vec![
                    "src/components/modals/".into(),
                    "src/components/filters/".into(),
                ],
                prohibited_antipatterns: vec![
                    "Never leave unlabeled inputs or submit forms silently on invalid empty required fields".into(),
                ],
            },
        ],
    }
}

fn build_page_quality_contract(
    category: FrontendCategory,
    page: &PageContract,
) -> PageQualityContract {
    let is_command = page.route == "/";
    let is_analytics = page.route == "/analytics";
    let is_board = page.route == "/board";
    let is_tasks = page.route == "/tasks";

    let primary_action = if is_command {
        "Single unmistakable primary CTA ('+ New Task' or primary cycle action) visually separated from secondary navigation shortcuts".into()
    } else if is_board || is_tasks {
        "Clear primary '+ Create Task' CTA paired with structured filter toolbar and View Switcher (Board / Table)".into()
    } else if is_analytics {
        "Interactive scope/project selector and report/CSV/snapshot trigger without burying the primary telemetry canvas".into()
    } else {
        page.required_controls
            .first()
            .cloned()
            .unwrap_or_else(|| "Primary creation or save action clearly highlighted".into())
    };

    let secondary_actions = if page.required_controls.len() > 1 {
        page.required_controls[1..].to_vec()
    } else {
        vec!["Secondary contextual filters, inspect links, and drawer triggers styled with subtle outline/ghost surfaces".into()]
    };

    let layout_expectations = if is_command {
        "1) Atmospheric operational hero banner with active cycle/workspace framing + single Primary CTA; 2) 4-column responsive KPI grid with mini Sparklines; 3) 2-column asymmetric split: primary Burndown/Trend SVG chart + Intelligent Focus Queue; 4) Project health + live activity feed & upcoming milestones".into()
    } else if is_analytics {
        "Asymmetric multi-panel analytics grid mixing Status Donut, Priority distribution bars, Cycle/Project velocity trendline, and Workload utilization summary without repeating identical chart blocks".into()
    } else if is_board {
        "Unified filter toolbar above a horizontally scrollable Kanban column lane container (max column card height well-spaced, drag-and-drop drop highlights, column count + points header, clean card faces with zero embedded <select> controls)".into()
    } else if is_tasks {
        "Search + multi-facet filter toolbar above an overflow-x-auto structured table with crisp column alignment, clear status/priority pills, and quick inspect trigger".into()
    } else {
        format!(
            "Structured header with clear hierarchy, followed by {} primary content zones using consistent L2/L3 surface elevation",
            page.primary_content.len()
        )
    };

    let visual_hierarchy = if is_command {
        "Clear 3-tier visual gravity: Tier 1 Hero cycle summary & Primary CTA -> Tier 2 Tabular KPI strip & primary Trend chart -> Tier 3 Supporting health, focus queue & activity timeline".into()
    } else {
        "Page title + 1-line operational subtitle (Tier 1) -> Primary filter/action toolbar (Tier 2) -> Structured cards/charts/table canvas (Tier 3)".into()
    };

    let data_density = match category {
        FrontendCategory::PortfolioEditorial => "Spacious editorial cadence with generous breathing room",
        _ if is_command || is_analytics => "Balanced telemetry density: crisp KPI numerals, 14-16px card padding, scannable multi-signal rows",
        _ => "Compact operational density: clear whitespace separation between groups, zero crowded multi-select card faces",
    }
    .into();

    let mut components = vec!["COMP-SHELL".into(), "COMP-PRIMITIVES".into()];
    if is_command || is_analytics || page.route == "/team" || page.route == "/projects/:id" {
        components.push("COMP-CHARTS".into());
    }
    if is_board || is_tasks || page.route == "/projects" || page.route == "/projects/:id" {
        components.push("COMP-CARDS-TABLES".into());
    }
    components.push("COMP-FORMS-FILTERS".into());

    PageQualityContract {
        page_id: page.id.clone(),
        route: page.route.clone(),
        title: page.name.clone(),
        purpose: page.purpose.clone(),
        required_information: page.primary_content.clone(),
        primary_action,
        secondary_actions,
        layout_expectations,
        visual_hierarchy,
        component_requirements: components,
        data_density,
        interaction_behavior: if page.interaction_criteria.is_empty() {
            page.important_interactions.clone()
        } else {
            page.interaction_criteria.clone()
        },
        responsive_behavior: vec![
            "Desktop (1440x1000): Persistent sidebar + full multi-column grid with balanced horizontal margins".into(),
            "Tablet (768x1024): Adaptive 2-column grids, compact header wrap, zero clipped controls".into(),
            "Mobile (390x844): Hamburger drawer navigation, single-column stacked cards, inner horizontal scroll on Kanban/tables, 0px document overflow".into(),
        ],
        accessibility_requirements: vec![
            "Single semantic H1/H2 hierarchy >= 1.5x body font size".into(),
            "All buttons, inputs, filters, and icon toggles have readable text or explicit aria-label".into(),
            "Text/background contrast passes readability bar (>= 4.5:1 primary copy)".into(),
        ],
        acceptance_conditions: [
            page.visual_criteria.clone(),
            page.empty_and_error_states.clone(),
        ]
        .concat(),
        linked_requirements: page.linked_requirements.clone(),
        implementation_node_id: None,
        verification_node_id: None,
    }
}

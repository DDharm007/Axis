use axis_core::{
    ApplicationArchitecture, BreakpointSpec, ComponentGroupSpec, DesignContract, PageContract,
    PromptIntelligenceProfile, ReqId, RouteSpec,
};
use axis_repo::RepositoryProfile;
use axis_requirements::PromptAnalysis;
use std::collections::BTreeMap;

/// Synthesize domain-adapted application architecture and an explicit UI/Design Contract
/// from prompt analysis, prompt intelligence, and repository grounding.
pub fn synthesize_architecture_and_design(
    analysis: &PromptAnalysis,
    intel: &PromptIntelligenceProfile,
    repo: &RepositoryProfile,
) -> (ApplicationArchitecture, DesignContract) {
    let lower = analysis.prompt.raw_text.to_ascii_lowercase();
    let is_web_app = lower.contains("react")
        || lower.contains("vite")
        || lower.contains("web application")
        || lower.contains("dashboard")
        || lower.contains("kanban")
        || lower.contains("saas")
        || repo
            .languages
            .keys()
            .any(|l| l == "typescript" || l == "javascript");

    if !is_web_app {
        return synthesize_non_ui_architecture(analysis, intel, repo);
    }

    let mut routes = Vec::new();
    let mut pages = Vec::new();
    let mut shared_components = vec![
        "AppShell (Responsive Sidebar + Contextual Topbar)".to_string(),
        "Modal & Confirmation Dialogs (Esc-closable, role=dialog/alertdialog)".to_string(),
        "FormValidation & Inline Error/EmptyState Components".to_string(),
    ];

    let link_reqs = |keywords: &[&str]| -> Vec<ReqId> {
        let mut matched: Vec<ReqId> = analysis
            .requirements
            .iter()
            .filter(|r| {
                let rl = r.text.to_ascii_lowercase();
                keywords.iter().any(|k| rl.contains(k))
            })
            .map(|r| r.id.clone())
            .collect();
        if matched.is_empty() {
            if let Some(first) = analysis.requirements.first() {
                matched.push(first.id.clone());
            }
        }
        matched
    };

    // 1. Command Center / Overview Dashboard
    if lower.contains("command center") || lower.contains("dashboard") || pages.is_empty() {
        let reqs = link_reqs(&["command center", "dashboard", "calculations", "activity"]);
        routes.push(RouteSpec {
            path: "/".into(),
            title: "Command Center".into(),
            purpose: "Operational overview of project health, workload, deadlines, delivery trends, and live activity".into(),
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-command-center".into(),
            name: "Command Center".into(),
            route: "/".into(),
            purpose: "Executive and engineering overview grounded in live workspace state and calculated KPIs".into(),
            primary_content: vec![
                "Live KPI summary cards (projects health, tasks status, overdue/at-risk counts, workload utilization)".into(),
                "Real-data delivery & status SVG visualization".into(),
                "Project health & upcoming milestones summary".into(),
                "Recent team activity timeline & urgent items".into(),
            ],
            important_interactions: vec![
                "Inspect overdue or blocked work directly into filtered views".into(),
                "Quick-create project or task".into(),
                "Navigate to project detail or team workload".into(),
            ],
            required_controls: vec![
                "Create Task button".into(),
                "Create Project button".into(),
                "Navigation links to deeper views".into(),
            ],
            empty_and_error_states: vec![
                "Empty workspace state with create guidance".into(),
                "Storage recovery banner on corrupted state".into(),
            ],
            visual_criteria: vec![
                "Clear typographic KPI hierarchy without horizontal overflow".into(),
                "At least one rendered data-driven chart SVG".into(),
            ],
            interaction_criteria: vec![
                "KPI counts match sum of underlying workspace tasks cleanly".into(),
            ],
            linked_requirements: reqs,
        });
    }

    // 2. Workspaces
    if lower.contains("workspace") {
        let reqs = link_reqs(&["workspace", "workspaces"]);
        routes.push(RouteSpec {
            path: "/workspaces".into(),
            title: "Workspaces".into(),
            purpose:
                "Multi-workspace switcher, creation, ownership overview, and workspace isolation"
                    .into(),
            linked_requirements: reqs.clone(),
        });
        shared_components.push("WorkspaceSwitcher (instant header workspace selector)".into());
        pages.push(PageContract {
            id: "page-workspaces".into(),
            name: "Workspaces".into(),
            route: "/workspaces".into(),
            purpose: "Manage multiple engineering workspaces and switch active operational scope".into(),
            primary_content: vec![
                "Workspace cards with member count, project count, open tasks, and health summary".into(),
                "Active workspace indicator and switcher".into(),
            ],
            important_interactions: vec![
                "Switch active workspace and immediately scope Dashboard/Projects/Tasks".into(),
                "Create or edit workspace metadata".into(),
            ],
            required_controls: vec![
                "Switch Workspace button".into(),
                "New Workspace dialog".into(),
            ],
            empty_and_error_states: vec!["Form validation for empty workspace name".into()],
            visual_criteria: vec!["Distinct active workspace badge & clean grid cards".into()],
            interaction_criteria: vec![
                "Switching workspace updates active project/task counts immediately and persists across refresh".into(),
            ],
            linked_requirements: reqs,
        });
    }

    // 3. Projects & Milestones
    if lower.contains("project") {
        let reqs = link_reqs(&["project", "milestone", "milestones"]);
        routes.push(RouteSpec {
            path: "/projects".into(),
            title: "Projects".into(),
            purpose: "Project lifecycle management, health status, milestones, and project detail inspection".into(),
            linked_requirements: reqs.clone(),
        });
        routes.push(RouteSpec {
            path: "/projects/:id".into(),
            title: "Project Detail".into(),
            purpose:
                "Project-specific milestones, scoped tasks, progress calculation, and activity log"
                    .into(),
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-projects".into(),
            name: "Projects Overview".into(),
            route: "/projects".into(),
            purpose: "Create, edit, delete (with confirmation), and inspect project health and milestones".into(),
            primary_content: vec![
                "Project cards/rows with status, health indicator, lead owner, milestone progress, and due date".into(),
            ],
            important_interactions: vec![
                "Create/edit/delete project with validation & confirmation".into(),
                "Open Project Detail view to inspect and toggle milestones & scoped tasks".into(),
            ],
            required_controls: vec![
                "New Project button".into(),
                "Project Detail trigger".into(),
                "Edit / Delete buttons".into(),
            ],
            empty_and_error_states: vec!["Empty project state when workspace has no projects".into()],
            visual_criteria: vec!["Distinct health badges (On Track / At Risk / Off Track) & progress bars".into()],
            interaction_criteria: vec![
                "Deleting project prompts confirmation and cleans up/updates dependent references".into(),
            ],
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-project-detail".into(),
            name: "Project Detail".into(),
            route: "/projects/:id".into(),
            purpose:
                "Dedicated detail view with milestones CRUD, scoped task list, and project activity"
                    .into(),
            primary_content: vec![
                "Project header with health selector & calculated completion bar".into(),
                "Milestone checklist with add/toggle actions".into(),
                "Scoped engineering tasks and project event history".into(),
            ],
            important_interactions: vec![
                "Add or complete a milestone".into(),
                "Create or update a task directly within the project".into(),
            ],
            required_controls: vec![
                "Add Milestone".into(),
                "Back to Projects".into(),
                "Scoped New Task".into(),
            ],
            empty_and_error_states: vec!["Fallback message if project not found".into()],
            visual_criteria: vec![
                "Clear separation between milestones, tasks, and activity feed".into(),
            ],
            interaction_criteria: vec![
                "Milestone completion updates project progress cleanly".into()
            ],
            linked_requirements: reqs,
        });
    }

    // 4. Kanban Board
    if lower.contains("kanban") || lower.contains("board") || lower.contains("task") {
        let reqs = link_reqs(&["kanban", "task", "statuses", "priorities"]);
        routes.push(RouteSpec {
            path: "/board".into(),
            title: "Kanban Board".into(),
            purpose: "Status-grouped interactive Kanban workflow with quick transitions, drag-and-drop/controls, and filters".into(),
            linked_requirements: reqs.clone(),
        });
        shared_components
            .push("TaskDetailDrawer (slide-over editor with comments & activity)".into());
        pages.push(PageContract {
            id: "page-kanban".into(),
            name: "Kanban Board".into(),
            route: "/board".into(),
            purpose: "Multi-column status workflow for engineering tasks with filtering and live status changes".into(),
            primary_content: vec![
                "Status columns (Backlog/Todo, In Progress, In Review, Done)".into(),
                "Task cards with priority, assignee avatar, labels, due date, and status control".into(),
            ],
            important_interactions: vec![
                "Move task status between columns via drag-and-drop and accessible status selector".into(),
                "Filter by search, project, priority, or assignee".into(),
            ],
            required_controls: vec![
                "Status selector / move action on cards".into(),
                "Search & Filter controls".into(),
                "New Task button".into(),
            ],
            empty_and_error_states: vec!["Per-column empty drop/placeholder state".into()],
            visual_criteria: vec!["Balanced multi-column Kanban layout without clipped cards".into()],
            interaction_criteria: vec!["Changing task status updates column counts & Command Center KPIs immediately".into()],
            linked_requirements: reqs,
        });
    }

    // 5. Engineering Task Table
    if lower.contains("table") || lower.contains("task") || lower.contains("sorting") {
        let reqs = link_reqs(&["table", "task", "filtering", "sorting", "searching"]);
        routes.push(RouteSpec {
            path: "/tasks".into(),
            title: "Task Table".into(),
            purpose: "Dense sortable/filterable engineering issue table with inline priority/status/assignee updates".into(),
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-table".into(),
            name: "Task Table".into(),
            route: "/tasks".into(),
            purpose: "Structured tabular task management with search, multi-facet filters, sorting, and bulk/row actions".into(),
            primary_content: vec![
                "Accessible semantic data table (Title, Project, Status, Priority, Assignee, Due Date, Actions)".into(),
                "Search input, status/priority/project/assignee filters, sort selector".into(),
            ],
            important_interactions: vec![
                "Inline edit status, priority, or assignee directly in table rows".into(),
                "Open detail drawer or delete with confirmation".into(),
            ],
            required_controls: vec![
                "Search box".into(),
                "Status/Priority/Project/Sort controls".into(),
                "Inline row status/priority selectors".into(),
            ],
            empty_and_error_states: vec!["Clear empty-filter state with one-click filter reset".into()],
            visual_criteria: vec!["Readable table alignment with responsive horizontal wrapper on narrow viewports".into()],
            interaction_criteria: vec!["Sorting and multi-filter combinations reflect deterministically in rendered rows".into()],
            linked_requirements: reqs,
        });
    }

    // 6. Roadmap / Timeline
    if lower.contains("roadmap") || lower.contains("timeline") {
        let reqs = link_reqs(&["roadmap", "milestone", "timelines"]);
        routes.push(RouteSpec {
            path: "/roadmap".into(),
            title: "Roadmap".into(),
            purpose: "Visual timeline of projects and milestones grouped by status/quarters with progress indicators".into(),
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-roadmap".into(),
            name: "Roadmap".into(),
            route: "/roadmap".into(),
            purpose: "Timeline visualization of active projects, milestones, target windows, and risk markers".into(),
            primary_content: vec![
                "Timeline grid showing projects and milestone date markers".into(),
                "Health and completion percentage overlays".into(),
            ],
            important_interactions: vec![
                "Filter roadmap by project health or status".into(),
                "Inspect linked project detail or milestone".into(),
            ],
            required_controls: vec![
                "Timeline filter controls".into(),
                "Project inspect trigger".into(),
            ],
            empty_and_error_states: vec!["Empty roadmap state when no dated milestones exist".into()],
            visual_criteria: vec!["Visual timeline bars proportional to schedule windows".into()],
            interaction_criteria: vec!["Milestone dates and project health synchronize with Projects view".into()],
            linked_requirements: reqs,
        });
    }

    // 7. Team Workload
    if lower.contains("team") || lower.contains("workload") {
        let reqs = link_reqs(&["team", "workload", "assignee"]);
        routes.push(RouteSpec {
            path: "/team".into(),
            title: "Team Workload".into(),
            purpose: "Engineering member directory, live capacity utilization, assignment load, and member detail view".into(),
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-team".into(),
            name: "Team Workload".into(),
            route: "/team".into(),
            purpose: "Monitor per-engineer workload, open vs completed task allocation, and rebalance assignments".into(),
            primary_content: vec![
                "Engineer workload cards with real assigned task count, overdue count, and capacity meter".into(),
                "Member detail panel listing assigned tasks".into(),
            ],
            important_interactions: vec![
                "Select team member to inspect assigned work".into(),
                "Reassign a task or inspect capacity alerts".into(),
            ],
            required_controls: vec![
                "Member selection cards/rows".into(),
                "Role filter or quick reassign control".into(),
            ],
            empty_and_error_states: vec!["Unassigned workload bucket & zero-task capacity display".into()],
            visual_criteria: vec!["Capacity utilization meters reflect real task counts".into()],
            interaction_criteria: vec!["Assigning a task immediately increments target engineer's workload meter".into()],
            linked_requirements: reqs,
        });
    }

    // 8. Analytics
    if lower.contains("analytics") || lower.contains("visualization") {
        let reqs = link_reqs(&["analytics", "visualization", "calculations"]);
        routes.push(RouteSpec {
            path: "/analytics".into(),
            title: "Analytics".into(),
            purpose: "Real-data engineering analytics: completion vs pending, priority breakdown, workload, delivery trends, date filters".into(),
            linked_requirements: reqs.clone(),
        });
        shared_components
            .push("DataCharts (SVG bar, stacked distribution, and trend visualizations)".into());
        pages.push(PageContract {
            id: "page-analytics".into(),
            name: "Engineering Analytics".into(),
            route: "/analytics".into(),
            purpose: "Real calculated engineering metrics and interactive visualizations driven from workspace data".into(),
            primary_content: vec![
                "Status & priority breakdown SVG charts".into(),
                "Team workload & project delivery comparison charts".into(),
                "Time window / project filter controls".into(),
            ],
            important_interactions: vec![
                "Filter analytics by date range or project".into(),
                "Verify chart totals match Command Center metrics".into(),
            ],
            required_controls: vec!["Range/Project filter selector".into()],
            empty_and_error_states: vec!["Zero-data graceful empty chart placeholder".into()],
            visual_criteria: vec!["Multiple legible data-driven SVG charts with labeled axes/legends".into()],
            interaction_criteria: vec!["Completing a task changes Analytics completion counts & chart bars".into()],
            linked_requirements: reqs,
        });
    }

    // 9. Settings & Personalization
    if lower.contains("setting") || lower.contains("workspace") {
        let reqs = link_reqs(&["settings", "workspace", "persist"]);
        routes.push(RouteSpec {
            path: "/settings".into(),
            title: "Settings".into(),
            purpose: "User profile, theme selection, notification preferences, workspace configuration, and JSON backup/reset".into(),
            linked_requirements: reqs.clone(),
        });
        pages.push(PageContract {
            id: "page-settings".into(),
            name: "Settings".into(),
            route: "/settings".into(),
            purpose: "Persist user preferences, theme selection, workspace settings, and safe data export/reset controls".into(),
            primary_content: vec![
                "Profile & role configuration form".into(),
                "Theme selection (Light / Dark / Slate) & compact/comfortable density toggle".into(),
                "Notification preference toggles & workspace configuration".into(),
                "Data backup export/import & sample data reset (with confirmation)".into(),
            ],
            important_interactions: vec![
                "Switch theme or density and preserve across page refresh".into(),
                "Edit workspace settings or user profile".into(),
            ],
            required_controls: vec![
                "Theme selector".into(),
                "Notification toggles".into(),
                "Save/Apply controls".into(),
            ],
            empty_and_error_states: vec!["Validation message for blank workspace/profile names".into()],
            visual_criteria: vec!["Clean sectioned configuration cards with clear active theme indicator".into()],
            interaction_criteria: vec!["Theme and settings persist in localStorage across browser reload".into()],
            linked_requirements: reqs,
        });
    }

    // Shared Command Palette & Notification Center
    if lower.contains("command") || lower.contains("search") {
        shared_components.push(
            "CommandPalette (Ctrl/Cmd+K & '/' modal for global search, route jump, quick-create)"
                .into(),
        );
    }
    if lower.contains("notification") || lower.contains("activity") {
        shared_components.push(
            "NotificationCenterDrawer (unread badge, mark read/all-read, live workspace events)"
                .into(),
        );
    }

    let mut design_tokens = BTreeMap::new();
    design_tokens.insert(
        "surface-canvas".into(),
        "#0b0f17 / #f6f8fb (theme-aware)".into(),
    );
    design_tokens.insert(
        "accent-primary".into(),
        "#4f46e5 (Cobalt-Indigo telemetry accent)".into(),
    );
    design_tokens.insert("status-healthy".into(), "#10b981".into());
    design_tokens.insert("status-risk".into(), "#f59e0b".into());
    design_tokens.insert("status-critical".into(), "#ef4444".into());
    design_tokens.insert(
        "typography".into(),
        "Inter / system-ui, tabular numerals for KPIs".into(),
    );

    let architecture = ApplicationArchitecture {
        shell_pattern: "Collapsible multi-workspace sidebar + sticky utility topbar (workspace switcher, global search/command trigger, notification bell, quick create)".into(),
        navigation_model: "Client-side state & hash-synchronized views so every page works cleanly without 404s across refresh".into(),
        routes,
        shared_layouts: vec![
            "Responsive Shell (248px fixed sidebar on desktop >= 1024px, slide-over drawer on mobile <= 768px)".into(),
            "Detail Slide-Over Drawer for Tasks & Notifications".into(),
        ],
        component_hierarchy: vec![
            ComponentGroupSpec {
                name: "Shell & Global Overlays".into(),
                responsibility: "Sidebar, Topbar, WorkspaceSwitcher, CommandPalette, NotificationDrawer, ConfirmDialog".into(),
                shared: true,
            },
            ComponentGroupSpec {
                name: "Core Views".into(),
                responsibility: "CommandCenter, Workspaces, Projects & ProjectDetail, KanbanBoard, TaskTable, Roadmap, TeamWorkload, Analytics, Settings".into(),
                shared: false,
            },
            ComponentGroupSpec {
                name: "Domain State & Persistence".into(),
                responsibility: "Pure immutable state reducers, referential cleanup on deletes, localStorage persistence & schema recovery, seed generator".into(),
                shared: true,
            },
        ],
        data_model: intel.entities.clone(),
        state_model: "Centralized typed React store (useReducer/Context) backed by pure domain functions for deterministic unit testing".into(),
        persistence_strategy: "Versioned localStorage snapshot with schema validation, corrupted-payload fallback warning banner, and JSON backup export/import".into(),
        design_tokens,
        breakpoints: vec![
            BreakpointSpec {
                label: "desktop".into(),
                width_px: 1440,
                height_px: 1000,
                layout_behavior: "Persistent sidebar + multi-column grids and side-by-side analytics".into(),
            },
            BreakpointSpec {
                label: "tablet".into(),
                width_px: 768,
                height_px: 1024,
                layout_behavior: "Compact collapsible sidebar + 2-column cards, scrollable tables".into(),
            },
            BreakpointSpec {
                label: "mobile".into(),
                width_px: 390,
                height_px: 844,
                layout_behavior: "Mobile menu drawer + single-column cards and zero horizontal page overflow".into(),
            },
        ],
        validation_rules: vec![
            "Non-empty required fields (project name, task title, workspace name) reject submission with accessible inline error".into(),
            "Referential integrity: deleting a project removes/reassigns dependent tasks and milestones only after explicit user confirmation".into(),
            "Corrupted persisted JSON recovers cleanly to default workspace with visible warning alert".into(),
        ],
        testing_strategy: vec![
            "Vitest unit tests for state reducers, calculations, filters, sorting, and storage validation".into(),
            "Strict TypeScript check (tsc -b) and zero-warning linter (oxlint)".into(),
            "Independent Playwright/Edge browser verification across all routes, viewports, interactions, and console assets".into(),
        ],
    };

    let design_contract = DesignContract {
        application_personality: if intel.application_category.contains("SaaS") {
            "High-craft developer-tool / Linear-inspired precision operations cockpit: crisp surfaces, clear hierarchy, tabular metrics, subtle borders over noisy shadows".into()
        } else {
            "Focused, responsive modern web workspace with clean typography and predictable controls".into()
        },
        visual_hierarchy: "KPI signal row -> primary operational canvas (charts/board/table) -> contextual detail & activity timeline".into(),
        navigation_structure: "Grouped left rail (Core, Views, Operations, Workspace) + global command trigger (Cmd/Ctrl+K) + notification bell".into(),
        page_density: "Balanced SaaS telemetry density (compact cards, 12-16px card padding, scannable badges)".into(),
        information_architecture: format!(
            "{} primary views connected cleanly around {} core data entities",
            pages.len(),
            intel.entities.len()
        ),
        data_visualization_strategy: "Custom lightweight accessible SVG bar, stacked distribution, and timeline visualizations computed strictly from live workspace tasks/projects".into(),
        interaction_patterns: vec![
            "Command palette (Cmd/Ctrl+K or '/') for instant navigation and task creation".into(),
            "Confirmation modal (role=alertdialog) before any destructive project/task/reset action".into(),
            "Keyboard Escape closes any open modal, palette, or detail drawer".into(),
        ],
        pages,
        shared_components,
        responsive_requirements: vec![
            "Zero horizontal document overflow at 1440x1000, 768x1024, and 390x844".into(),
            "Touch-friendly mobile menu drawer toggle at <= 768px".into(),
        ],
        accessibility_expectations: vec![
            "Explicit aria-label / htmlFor bindings on all form fields, filters, and icon actions".into(),
            "Semantic landmarks (nav, header, main, section) and keyboard focus management".into(),
        ],
        inferred_decisions: vec![
            "Revisable UI decision: hash-synchronized client routing instead of server-side redirects for Vite static preview compatibility".into(),
            "Revisable UI decision: built-in SVG chart primitives so visualizations stay responsive, accessible, and zero-network".into(),
            "Revisable UI decision: keyboard shortcuts Cmd/Ctrl+K (Command Palette) and '/' (Global Search)".into(),
        ],
    };

    (architecture, design_contract)
}

fn synthesize_non_ui_architecture(
    analysis: &PromptAnalysis,
    intel: &PromptIntelligenceProfile,
    repo: &RepositoryProfile,
) -> (ApplicationArchitecture, DesignContract) {
    let mut design_tokens = BTreeMap::new();
    design_tokens.insert("interface-mode".into(), "cli-or-library".into());

    let routes: Vec<RouteSpec> = analysis
        .requirements
        .iter()
        .take(5)
        .map(|r| RouteSpec {
            path: r.id.to_string(),
            title: r.title.clone(),
            purpose: r.text.clone(),
            linked_requirements: vec![r.id.clone()],
        })
        .collect();

    let arch = ApplicationArchitecture {
        shell_pattern: format!("Non-UI architecture ({})", intel.application_category),
        navigation_model: "Module / API surface invocation".into(),
        routes,
        shared_layouts: Vec::new(),
        component_hierarchy: vec![ComponentGroupSpec {
            name: "Core Implementation Modules".into(),
            responsibility: format!("Repositories detected: {:?}", repo.languages),
            shared: true,
        }],
        data_model: intel.entities.clone(),
        state_model: "Deterministic library/service state".into(),
        persistence_strategy: "Repository-native persistence".into(),
        design_tokens,
        breakpoints: Vec::new(),
        validation_rules: vec!["Input & boundary validation per requirement contracts".into()],
        testing_strategy: vec!["Automated unit and integration verification".into()],
    };

    let design = DesignContract {
        application_personality: "Non-visual library / CLI execution".into(),
        visual_hierarchy: "N/A".into(),
        navigation_structure: "N/A".into(),
        page_density: "N/A".into(),
        information_architecture: "Module-oriented API / command graph".into(),
        data_visualization_strategy: "N/A".into(),
        interaction_patterns: Vec::new(),
        pages: Vec::new(),
        shared_components: Vec::new(),
        responsive_requirements: Vec::new(),
        accessibility_expectations: Vec::new(),
        inferred_decisions: vec!["Detected non-UI domain; omitted browser/UI page contracts".into()],
    };

    (arch, design)
}

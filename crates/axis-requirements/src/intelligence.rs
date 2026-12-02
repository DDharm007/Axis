use crate::parser::PromptAnalysis;
use axis_core::{
    DataEntitySpec, ExtractionKind, PromptIntelligenceProfile, ReqId, Requirement,
    RequirementCategory, RequirementClassification, RequirementDomainRole, RequirementOrigin,
    RequirementPriority,
};
use std::collections::BTreeMap;

/// Derive deep V2 prompt intelligence (domain, entities, relationships, workflows, and epistemic
/// requirement classifications) from the preserved raw prompt and extracted clauses.
pub fn analyze_prompt_intelligence(analysis: &PromptAnalysis) -> PromptIntelligenceProfile {
    let lower_all = analysis.prompt.raw_text.to_ascii_lowercase();

    let primary_objective = analysis
        .requirements
        .first()
        .map(|r| r.text.clone())
        .unwrap_or_else(|| {
            analysis
                .prompt
                .raw_text
                .lines()
                .next()
                .unwrap_or("")
                .trim()
                .to_string()
        });

    let application_category = detect_application_category(&lower_all);
    let target_audience = detect_target_audience(&lower_all);
    let business_domain = detect_business_domain(&lower_all);
    let entities = extract_data_entities(&lower_all);
    let workflows = extract_workflows(&lower_all, &analysis.requirements);

    let mut classifications = BTreeMap::new();
    for (idx, req) in analysis.requirements.iter().enumerate() {
        let cls = classify_requirement_v2(req, idx == 0);
        classifications.insert(req.id.clone(), cls);
    }

    PromptIntelligenceProfile {
        primary_objective,
        application_category,
        target_audience,
        business_domain,
        entities,
        workflows,
        classifications,
    }
}

fn detect_application_category(lower: &str) -> String {
    if contains_any(
        lower,
        &["engineering operations", "saas", "workspaces", "analytics"],
    ) && contains_any(lower, &["react", "vite", "web", "dashboard"])
    {
        "Multi-Workspace SaaS Web Application".into()
    } else if contains_any(
        lower,
        &["react", "vite", "dashboard", "web application", "frontend"],
    ) {
        "Interactive Web Application (SPA)".into()
    } else if contains_any(lower, &["cli", "subcommand", "terminal"]) {
        "Command-Line Tool".into()
    } else if contains_any(
        lower,
        &["rest", "graphql", "endpoint", "api server", "backend"],
    ) {
        "Backend API Service".into()
    } else {
        "Software Engineering System".into()
    }
}

fn detect_target_audience(lower: &str) -> String {
    if contains_any(lower, &["software development teams", "engineering teams"]) {
        "Software engineering & product delivery teams".into()
    } else if contains_any(lower, &["developer", "engineers"]) {
        "Software developers & technical operators".into()
    } else {
        "Product users & operators".into()
    }
}

fn detect_business_domain(lower: &str) -> String {
    if contains_any(
        lower,
        &[
            "engineering operations",
            "sprint",
            "roadmap",
            "workload",
            "milestone",
        ],
    ) {
        "Engineering Operations, Project Delivery & Team Analytics".into()
    } else if contains_any(
        lower,
        &[
            "project-management",
            "project management",
            "kanban",
            "tasks",
        ],
    ) {
        "Project & Task Management".into()
    } else {
        "General Software Engineering".into()
    }
}

fn extract_data_entities(lower: &str) -> Vec<DataEntitySpec> {
    let mut entities = Vec::new();

    if lower.contains("workspace") {
        entities.push(DataEntitySpec {
            name: "Workspace".into(),
            fields: vec![
                "id".into(),
                "name".into(),
                "slug".into(),
                "description".into(),
                "accentColor".into(),
                "settings".into(),
                "createdAt".into(),
            ],
            relationships: vec![
                "has_many Projects".into(),
                "has_many TeamMembers".into(),
                "has_many Notifications".into(),
            ],
        });
    }

    if lower.contains("project") {
        entities.push(DataEntitySpec {
            name: "Project".into(),
            fields: vec![
                "id".into(),
                "workspaceId".into(),
                "name".into(),
                "summary".into(),
                "status".into(),
                "health".into(),
                "leadId".into(),
                "color".into(),
                "targetDate".into(),
                "updatedAt".into(),
            ],
            relationships: vec![
                "belongs_to Workspace".into(),
                "has_many Milestones".into(),
                "has_many Tasks".into(),
            ],
        });
    }

    if lower.contains("milestone") || lower.contains("roadmap") {
        entities.push(DataEntitySpec {
            name: "Milestone".into(),
            fields: vec![
                "id".into(),
                "projectId".into(),
                "title".into(),
                "dueDate".into(),
                "status".into(),
                "progressPct".into(),
            ],
            relationships: vec!["belongs_to Project".into()],
        });
    }

    if lower.contains("task") || lower.contains("kanban") || lower.contains("issue") {
        entities.push(DataEntitySpec {
            name: "EngineeringTask".into(),
            fields: vec![
                "id".into(),
                "workspaceId".into(),
                "projectId".into(),
                "title".into(),
                "description".into(),
                "status".into(),
                "priority".into(),
                "assigneeId".into(),
                "labels".into(),
                "dueDate".into(),
                "comments".into(),
                "updatedAt".into(),
            ],
            relationships: vec![
                "belongs_to Project".into(),
                "assigned_to TeamMember".into(),
                "emits ActivityEvent".into(),
            ],
        });
    }

    if contains_any(lower, &["team", "workload", "assignee"]) {
        entities.push(DataEntitySpec {
            name: "TeamMember".into(),
            fields: vec![
                "id".into(),
                "workspaceId".into(),
                "name".into(),
                "role".into(),
                "capacityHours".into(),
                "avatarColor".into(),
            ],
            relationships: vec!["assigned_many EngineeringTasks".into()],
        });
    }

    if contains_any(lower, &["activity", "feed", "notification"]) {
        entities.push(DataEntitySpec {
            name: "ActivityEventAndNotification".into(),
            fields: vec![
                "id".into(),
                "workspaceId".into(),
                "actorId".into(),
                "entityType".into(),
                "entityId".into(),
                "summary".into(),
                "read".into(),
                "timestamp".into(),
            ],
            relationships: vec!["references Project/Task in Workspace".into()],
        });
    }

    if contains_any(lower, &["setting", "preference", "theme"]) {
        entities.push(DataEntitySpec {
            name: "WorkspaceSettings".into(),
            fields: vec![
                "theme".into(),
                "density".into(),
                "notificationsEnabled".into(),
                "defaultView".into(),
                "profileName".into(),
                "profileRole".into(),
            ],
            relationships: vec!["scoped_to User & Workspace".into()],
        });
    }

    entities
}

fn extract_workflows(lower: &str, reqs: &[Requirement]) -> Vec<String> {
    let mut workflows = Vec::new();
    let checks = [
        ("workspace", "Switch workspaces cleanly with scoped projects, tasks, team capacity, and notifications"),
        ("project", "Create, edit, delete (with confirmation), and inspect project health & milestones"),
        ("kanban", "Manage tasks across Kanban Board, Table, and Roadmap/Timeline views with live status/priority updates"),
        ("search", "Global search & keyboard command palette navigation (Cmd/Ctrl+K) with quick-create actions"),
        ("workload", "Inspect team capacity & rebalance task assignees across engineers"),
        ("analytics", "Filter real application analytics charts across project delivery, status, priority, and workload"),
        ("notification", "Read, filter, and mark workspace notifications read/unread alongside live activity feeds"),
        ("setting", "Persist theme, workspace settings, notification preferences, and profile configuration across reload"),
    ];
    for (kw, desc) in checks {
        if lower.contains(kw) {
            workflows.push(desc.to_string());
        }
    }
    if workflows.is_empty() {
        for req in reqs.iter().take(5) {
            workflows.push(req.text.clone());
        }
    }
    workflows
}

fn classify_requirement_v2(req: &Requirement, is_first: bool) -> RequirementClassification {
    let lower = req.text.to_ascii_lowercase();

    let (origin, revisable, rationale) = if req.ambiguous {
        (
            RequirementOrigin::UnresolvedAmbiguity,
            true,
            req.ambiguity_reason
                .clone()
                .unwrap_or_else(|| "Ambiguous qualifier requires explicit decision".into()),
        )
    } else if req.extraction == ExtractionKind::Implicit {
        (
            RequirementOrigin::StronglyImplied,
            false,
            "Derived engineering/verification invariant required for dependable execution".into(),
        )
    } else if req.priority == RequirementPriority::Preference {
        (
            RequirementOrigin::OptionalEnhancement,
            true,
            "Stated as a non-mandatory preference".into(),
        )
    } else {
        (
            RequirementOrigin::Explicit,
            false,
            "Explicitly requested in user prompt span".into(),
        )
    };

    let role = if is_first && contains_any(&lower, &["build", "create", "implement"]) {
        RequirementDomainRole::Objective
    } else if req.category == RequirementCategory::AcceptanceCriterion
        || contains_any(&lower, &["tested", "browser", "verify", "verification"])
    {
        RequirementDomainRole::AcceptanceCriterion
    } else if req.category == RequirementCategory::Delivery {
        RequirementDomainRole::Delivery
    } else if contains_any(&lower, &["persist", "refresh", "storage", "state"]) {
        RequirementDomainRole::StatePersistence
    } else if contains_any(&lower, &["validation", "empty", "error"]) {
        RequirementDomainRole::ValidationError
    } else if contains_any(
        &lower,
        &["responsive", "mobile", "tablet", "accessible", "keyboard"],
    ) {
        RequirementDomainRole::ResponsiveA11y
    } else if contains_any(&lower, &["security", "secret", "auth"]) {
        RequirementDomainRole::Security
    } else if contains_any(&lower, &["navigation", "command", "search", "shortcut"]) {
        RequirementDomainRole::Navigation
    } else if contains_any(
        &lower,
        &[
            "command center",
            "dashboard",
            "kanban",
            "table",
            "roadmap",
            "analytics",
            "settings",
            "workload",
            "page",
        ],
    ) {
        RequirementDomainRole::PageSpec
    } else if contains_any(
        &lower,
        &["component", "visual", "typography", "spacing", "layout"],
    ) {
        RequirementDomainRole::ComponentSpec
    } else if contains_any(
        &lower,
        &["workspace", "project", "milestone", "task", "team", "seed"],
    ) {
        RequirementDomainRole::DataEntity
    } else if contains_any(
        &lower,
        &["creating", "editing", "deleting", "filtering", "sorting"],
    ) {
        RequirementDomainRole::Workflow
    } else {
        RequirementDomainRole::Capability
    };

    let _: ReqId = req.id.clone();
    RequirementClassification {
        req_id: req.id.clone(),
        origin,
        role,
        revisable,
        rationale,
    }
}

fn contains_any(haystack: &str, needles: &[&str]) -> bool {
    needles.iter().any(|n| haystack.contains(n))
}

//! V2.1 12-dimension visual observation evaluator and bounded iterative refinement ledger.

use crate::browser::{verify_browser_application, BrowserVerifyRequest};
use crate::ledger::append_anchored_evidence;
use crate::snapshot::capture_workspace_snapshot;
use axis_core::{
    AxisConfig, AxisError, BrowserVerificationReport, DefectSeverity, EvidenceFreshness,
    EvidenceId, EvidenceRecord, EvidenceVerdict, GraphMutationKind, MeasuredPageVisualMetrics,
    NodeId, PageQualityContract, RefinementIterationRecord, ReqId, Result, RunId, VerifId,
    VisualCritiqueReport, VisualDimension, VisualFinding,
};
use axis_graph::{apply_graph_mutation, GraphMutationRequest};
use axis_runtime::AxisStore;
use axis_security::canonicalize_path;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VisualCritiqueRequest {
    pub run_id: RunId,
    pub url: String,
    pub runner_script: PathBuf,
    pub node_program: String,
    pub iterations_dir: Option<PathBuf>,
    pub max_iterations: u32,
    pub spawn_corrective_tasks: bool,
    pub timeout_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VisualCritiqueOutcome {
    pub report: VisualCritiqueReport,
    pub browser_report: BrowserVerificationReport,
    pub functional_evidence: EvidenceRecord,
    pub visual_evidence: EvidenceRecord,
    pub spawned_tasks: Vec<NodeId>,
}

/// Evaluate all 12 visual dimensions purely from measured browser DOM/CSS telemetry
/// and page quality contracts (no fabricated subjective scores).
pub fn evaluate_12_dimension_critique(
    metrics: &[MeasuredPageVisualMetrics],
    browser_report: &BrowserVerificationReport,
    page_contracts: &[PageQualityContract],
) -> Vec<VisualFinding> {
    let mut findings = Vec::new();
    let mut counter = 1usize;

    let mut push_finding = |dimension: VisualDimension,
                            severity: DefectSeverity,
                            route: &str,
                            viewport: &str,
                            area: &str,
                            observation: String,
                            fix_guidance: String| {
        let id = format!("VISF-{counter:03}");
        counter += 1;
        findings.push(VisualFinding {
            id,
            dimension,
            severity,
            route: route.to_string(),
            viewport: viewport.to_string(),
            selector_or_area: area.to_string(),
            observation,
            fix_guidance,
            corrective_node_id: None,
            resolved: false,
        });
    };

    if metrics.is_empty() {
        let msg = browser_report
            .defects
            .first()
            .map(|d| d.description.clone())
            .unwrap_or_else(|| "Browser probe returned zero measured page metrics.".into());
        push_finding(
            VisualDimension::Completeness,
            DefectSeverity::Critical,
            "/",
            "all",
            "browser-probe",
            msg,
            "Resolve browser navigation/runtime blocker so every route captures full visual telemetry.".into(),
        );
        return findings;
    }

    // 1. Information Architecture & Route Reachability
    for p in &browser_report.pages_checked {
        if !p.route_exists {
            let expected = page_contracts
                .iter()
                .find(|c| c.route == p.route)
                .map(|c| c.title.as_str())
                .unwrap_or(&p.page_id);
            push_finding(
                VisualDimension::InformationArchitecture,
                DefectSeverity::Major,
                &p.route,
                "desktop",
                &p.page_id,
                format!("Declared route '{}' ({}) was unreachable via navigation controls.", expected, p.route),
                format!("Add clear navigation trigger in AppShell or route switcher targeting '{}' ({}).", expected, p.route),
            );
        }
    }

    for m in metrics {
        let is_landing = m.route == "/" || m.route == "/command-center";
        let is_analytical = is_landing || m.route.contains("analytics");

        // 2. Completeness (errors, failed network assets, broken images, empty content)
        if m.console_error_count > 0 || m.network_failure_count > 0 || m.broken_image_count > 0 {
            push_finding(
                VisualDimension::Completeness,
                DefectSeverity::Critical,
                &m.route,
                &m.viewport_label,
                "runtime-health",
                format!(
                    "Runtime defects on {} ({}): console_errors={}, network_failures={}, broken_images={}.",
                    m.route, m.viewport_label, m.console_error_count, m.network_failure_count, m.broken_image_count
                ),
                "Eliminate all uncaught console errors, 4xx/5xx asset requests, and broken image elements.".into(),
            );
        }
        if m.text_length < 60 {
            push_finding(
                VisualDimension::Completeness,
                DefectSeverity::Critical,
                &m.route,
                &m.viewport_label,
                "main",
                format!(
                    "Route {} ({}) rendered minimal/placeholder text ({} chars).",
                    m.route, m.viewport_label, m.text_length
                ),
                "Populate complete domain content, headings, primary controls, and structured empty states.".into(),
            );
        }

        // 3. Responsive Quality across every measured route & viewport
        if m.horizontal_overflow_px > 2 {
            push_finding(
                VisualDimension::ResponsiveQuality,
                DefectSeverity::Major,
                &m.route,
                &m.viewport_label,
                "documentElement",
                format!(
                    "Horizontal document overflow of {}px measured on {} at {} ({}x{}).",
                    m.horizontal_overflow_px, m.route, m.viewport_label, m.width_px, m.height_px
                ),
                "Wrap wide Kanban/table containers in overflow-x-auto and ensure grid/flex children set min-w-0 cleanly.".into(),
            );
        }

        // 4. Visual Hierarchy & 5. Typography
        if m.viewport_label == "desktop" {
            if is_landing && m.heading_body_ratio_x100 < 145 {
                push_finding(
                    VisualDimension::VisualHierarchy,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "h1,h2",
                    format!(
                        "Weak focal heading scale on landing route {}: heading/body ratio is {:.2}x ({}px vs {}px body; expected >= 1.45x).",
                        m.route,
                        f64::from(m.heading_body_ratio_x100) / 100.0,
                        f64::from(m.heading_px_x10) / 10.0,
                        f64::from(m.body_px_x10) / 10.0
                    ),
                    "Introduce a distinct hero/operational banner or stronger H1/H2 typographic contrast (>= 1.5x body size) above secondary panels.".into(),
                );
            } else if m.heading_body_ratio_x100 < 128 {
                push_finding(
                    VisualDimension::Typography,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "h1,h2",
                    format!(
                        "Compressed typographic scale on {}: heading/body ratio is only {:.2}x.",
                        m.route,
                        f64::from(m.heading_body_ratio_x100) / 100.0
                    ),
                    "Increase primary section heading font-size/weight separation from body copy."
                        .into(),
                );
            }

            if m.body_px_x10 < 120 {
                push_finding(
                    VisualDimension::Typography,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "body",
                    format!(
                        "Body font size measured {}px (< 12px readability floor).",
                        f64::from(m.body_px_x10) / 10.0
                    ),
                    "Set base body typography >= 14px with comfortable line-height.".into(),
                );
            }

            if is_landing && m.primary_cta_count == 0 {
                push_finding(
                    VisualDimension::VisualHierarchy,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "header-actions",
                    "Landing view lacks a visually distinct primary accent CTA button.".into(),
                    "Promote one high-contrast primary action (e.g., '+ New Task') while keeping sibling shortcuts secondary/ghost.".into(),
                );
            } else if m.primary_cta_count > 5 {
                push_finding(
                    VisualDimension::VisualHierarchy,
                    DefectSeverity::Minor,
                    &m.route,
                    &m.viewport_label,
                    "main-buttons",
                    format!("{} competing primary CTA buttons detected on {}; dilutes focal hierarchy.", m.primary_cta_count, m.route),
                    "Reserve solid accent button styling for 1-2 key actions; demote secondary actions to outline/ghost variants.".into(),
                );
            }
        }

        // 6. Spacing & 7. Composition (clipping/truncation collisions)
        if m.clipped_text_element_count > 0 {
            let sev = if m.clipped_text_element_count >= 3 {
                DefectSeverity::Major
            } else {
                DefectSeverity::Minor
            };
            push_finding(
                VisualDimension::Spacing,
                sev,
                &m.route,
                &m.viewport_label,
                "headings/buttons/th",
                format!(
                    "{} text/heading/button element(s) overflowed their containers horizontally on {} ({}).",
                    m.clipped_text_element_count, m.route, m.viewport_label
                ),
                "Adjust grid track sizing, flex wrapping, or padding so labels and column headers fit cleanly without clipping.".into(),
            );
            if m.clipped_text_element_count >= 3 {
                push_finding(
                    VisualDimension::Composition,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "layout-grid",
                    format!("Layout congestion caused {} clipped controls on {} ({}).", m.clipped_text_element_count, m.route, m.viewport_label),
                    "Relax card/toolbar column density or wrap controls cleanly at smaller breakpoints.".into(),
                );
            }
        }

        // 8. Content Density & 9. Component Consistency (no raw <select> inside cards)
        if m.card_embedded_select_count > 0 {
            push_finding(
                VisualDimension::ContentDensity,
                DefectSeverity::Major,
                &m.route,
                &m.viewport_label,
                "article select",
                format!(
                    "{} raw <select> dropdown control(s) embedded directly inside card faces on {}.",
                    m.card_embedded_select_count, m.route
                ),
                "Remove raw <select> inputs from card faces; render crisp status/priority pill badges and edit fields via slide-over detail drawer or compact action menu.".into(),
            );
            push_finding(
                VisualDimension::ComponentConsistency,
                DefectSeverity::Minor,
                &m.route,
                &m.viewport_label,
                "card-primitives",
                format!("Card primitive inconsistency on {}: native form <select> elements mixed into card summaries.", m.route),
                "Standardize cards around shared PriorityBadge, TagPill, Avatar, and DetailDrawer interactions.".into(),
            );
        }

        // 10. Interaction Clarity
        if m.interactive_control_count < 2 {
            push_finding(
                VisualDimension::InteractionClarity,
                DefectSeverity::Major,
                &m.route,
                &m.viewport_label,
                "controls",
                format!("Route {} ({}) exposed only {} interactive control(s).", m.route, m.viewport_label, m.interactive_control_count),
                "Ensure clear interactive triggers (create, filter, inspect, or switch view) are accessible on every route.".into(),
            );
        }

        // 11. Data Visualization idiom variety & presence
        if m.viewport_label == "desktop" && is_analytical {
            if m.svg_chart_count == 0 {
                push_finding(
                    VisualDimension::DataVisualization,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "svg-charts",
                    format!("Analytical/overview route {} rendered zero SVG/canvas data visualizations.", m.route),
                    "Render real-data SVG visualizations (e.g., Trend/Burndown area chart, Status Donut, or Sparklines) grounded in workspace metrics.".into(),
                );
            } else if m.svg_chart_count >= 2
                && m.svg_path_polyline_circle_count == 0
                && m.svg_rect_count > 2
            {
                push_finding(
                    VisualDimension::DataVisualization,
                    DefectSeverity::Major,
                    &m.route,
                    &m.viewport_label,
                    "svg-charts",
                    format!(
                        "All {} charts on {} render only flat <rect> bars ({} rects, 0 curve/polyline/donut primitives).",
                        m.svg_chart_count, m.route, m.svg_rect_count
                    ),
                    "Diversify visualizations using interactive Trend/Burndown area/polyline charts, Status Donut charts, and KPI Sparklines alongside bar comparisons.".into(),
                );
            }
        }

        // 12. Accessibility (measured WCAG contrast)
        if m.low_contrast_element_count > 3 || m.min_text_contrast_x100 < 300 {
            push_finding(
                VisualDimension::Accessibility,
                DefectSeverity::Major,
                &m.route,
                &m.viewport_label,
                "text-contrast",
                format!(
                    "Contrast readability issue on {} ({}): lowest measured contrast {:.2}:1 ({} elements below threshold).",
                    m.route,
                    m.viewport_label,
                    f64::from(m.min_text_contrast_x100) / 100.0,
                    m.low_contrast_element_count
                ),
                "Increase text/surface ink contrast tokens so body text achieves >= 4.5:1 and secondary muted labels achieve >= 3.0:1.".into(),
            );
        }
    }

    findings
}

/// Run one visual capture + 12-dimension critique iteration, preserving prior iteration screenshots,
/// reconciling resolved findings, optionally spawning traceable corrective tasks, and recording
/// hash-linked `VERIF-BROWSER` and `VERIF-VISUAL` evidence.
pub async fn verify_visual_iteration(
    config: &AxisConfig,
    store: &AxisStore,
    req: &VisualCritiqueRequest,
) -> Result<VisualCritiqueOutcome> {
    let root_canon = canonicalize_path(".", &config.workspace_root);
    let mut graph = store.get_graph_snapshot(&req.run_id, None).await?;
    let _run = store.get_run(&req.run_id).await?;

    let prev_report = graph.visual_critique.clone();
    let iteration = prev_report
        .as_ref()
        .map(|r| r.current_iteration + 1)
        .unwrap_or(1);
    let max_iterations = req.max_iterations.max(1);

    let run_dir = config.run_dir(req.run_id.as_str());
    let base_iters_dir = req
        .iterations_dir
        .clone()
        .unwrap_or_else(|| run_dir.join("visual_iterations"));
    let iter_dir = base_iters_dir.join(format!("iter-{iteration}"));
    let shots_dir = iter_dir.join("screenshots");
    let report_out = iter_dir.join("browser_report.json");
    let visual_metrics_path = report_out.with_extension("visual.json");

    let browser_outcome = verify_browser_application(
        config,
        store,
        &BrowserVerifyRequest {
            run_id: req.run_id.clone(),
            url: req.url.clone(),
            runner_script: req.runner_script.clone(),
            node_program: req.node_program.clone(),
            screenshots_dir: shots_dir.clone(),
            report_out: report_out.clone(),
            timeout_secs: req.timeout_secs,
        },
    )
    .await?;

    // Reload graph after verify_browser_application saved `browser_verification`
    graph = store.get_graph_snapshot(&req.run_id, None).await?;

    let metrics: Vec<MeasuredPageVisualMetrics> = if visual_metrics_path.exists() {
        let raw = std::fs::read_to_string(&visual_metrics_path)?;
        serde_json::from_str(&raw).map_err(|e| AxisError::VerificationGateFailed {
            node_id: "VERIF-VISUAL".into(),
            reason: format!("invalid visual telemetry JSON: {e}"),
        })?
    } else {
        Vec::new()
    };

    let current_snapshot = capture_workspace_snapshot(&root_canon)?;
    let mut current_findings = evaluate_12_dimension_critique(
        &metrics,
        &browser_outcome.report,
        &graph.page_quality_contracts,
    );

    let mut resolved_ids = Vec::new();
    let mut history_findings = Vec::new();
    if let Some(prev) = &prev_report {
        let open_signatures: BTreeSet<String> = current_findings
            .iter()
            .map(|f| format!("{:?}|{}|{}", f.dimension, f.route, f.viewport))
            .collect();
        for mut old in prev.findings.clone() {
            let sig = format!("{:?}|{}|{}", old.dimension, old.route, old.viewport);
            if !old.resolved && !open_signatures.contains(&sig) {
                old.resolved = true;
                resolved_ids.push(old.id.clone());
                history_findings.push(old);
            }
        }
    }

    let critical_count = current_findings
        .iter()
        .filter(|f| f.severity == DefectSeverity::Critical)
        .count();
    let major_count = current_findings
        .iter()
        .filter(|f| f.severity == DefectSeverity::Major)
        .count();
    let minor_count = current_findings
        .iter()
        .filter(|f| f.severity == DefectSeverity::Minor)
        .count();

    let mut spawned_tasks = Vec::new();
    if req.spawn_corrective_tasks
        && (critical_count > 0 || major_count > 0)
        && iteration < max_iterations
    {
        let target_node = if graph
            .execution_nodes
            .contains_key(&NodeId::new("NODE-CRITIQUE-VISUAL"))
        {
            NodeId::new("NODE-CRITIQUE-VISUAL")
        } else {
            NodeId::new("NODE-FINAL-AUDIT")
        };

        // Group actionable Critical/Major defects cleanly (capped at 4 tasks per iteration)
        let mut seen_groups = BTreeSet::new();
        for finding in current_findings.iter_mut() {
            if !matches!(
                finding.severity,
                DefectSeverity::Critical | DefectSeverity::Major
            ) {
                continue;
            }
            let group_key = format!("{}::{}", finding.dimension.as_str(), finding.route);
            if seen_groups.contains(&group_key) || seen_groups.len() >= 4 {
                continue;
            }
            seen_groups.insert(group_key);

            let mut target_scope = vec!["src/".to_string()];
            if finding.dimension == VisualDimension::DataVisualization {
                target_scope.push("src/components/charts/".into());
            } else if finding.dimension == VisualDimension::VisualHierarchy
                || finding.dimension == VisualDimension::Typography
            {
                target_scope.push("src/styles/".into());
                target_scope.push("src/index.css".into());
            }

            let ver = apply_graph_mutation(
                &mut graph,
                &GraphMutationRequest {
                    kind: GraphMutationKind::InsertDynamicRecoveryTask,
                    target_node: Some(target_node.clone()),
                    title: format!(
                        "[Visual Iter {}] Fix {:?} on {}",
                        iteration, finding.dimension, finding.route
                    ),
                    reason: format!("{} -> Fix: {}", finding.observation, finding.fix_guidance),
                    new_scope: target_scope,
                    affected_requirements: Vec::new(),
                    validator_command: Vec::new(),
                },
            )?;
            if let Some(new_nid) = ver
                .affected_nodes
                .iter()
                .find(|n| n.as_str().starts_with("NODE-DYNAMIC-"))
                .cloned()
            {
                finding.corrective_node_id = Some(new_nid.clone());
                spawned_tasks.push(new_nid);
            }
        }
    }

    let captured_screenshots: Vec<String> = metrics
        .iter()
        .map(|m| m.screenshot_path.clone())
        .filter(|p| !p.is_empty())
        .collect();

    let passed = critical_count == 0
        && major_count == 0
        && browser_outcome.report.passed
        && browser_outcome.functional_evidence.verdict == EvidenceVerdict::Pass;

    let mut iterations = prev_report.map(|r| r.iterations).unwrap_or_default();
    iterations.push(RefinementIterationRecord {
        iteration,
        tree_snapshot_sha256: Some(current_snapshot.tree_sha256.clone()),
        screenshot_dir: shots_dir.to_string_lossy().into_owned(),
        captured_screenshots,
        critical_count,
        major_count,
        minor_count,
        findings_opened: current_findings.iter().map(|f| f.id.clone()).collect(),
        findings_resolved: resolved_ids,
        spawned_corrective_nodes: spawned_tasks.clone(),
        passed,
    });

    let mut all_findings = history_findings;
    all_findings.extend(current_findings);

    let critique_report = VisualCritiqueReport {
        url: req.url.clone(),
        max_iterations,
        current_iteration: iteration,
        page_metrics: metrics,
        findings: all_findings,
        iterations,
        unresolved_critical: critical_count,
        unresolved_major: major_count,
        passed,
    };

    graph.visual_critique = Some(critique_report.clone());

    let visual_report_json = iter_dir.join("visual_critique.json");
    std::fs::write(
        &visual_report_json,
        serde_json::to_string_pretty(&critique_report)?,
    )?;

    // Record authoritative VERIF-VISUAL evidence tied to the new graph version and live tree hash.
    let all_reqs: Vec<ReqId> = graph.requirements.keys().cloned().collect();
    let vis_verdict = if passed {
        EvidenceVerdict::Pass
    } else {
        EvidenceVerdict::Fail
    };
    let vis_fresh = if passed {
        EvidenceFreshness::Fresh
    } else {
        EvidenceFreshness::Stale
    };
    let vis_rec = EvidenceRecord {
        id: EvidenceId::generate(),
        run_id: req.run_id.clone(),
        graph_version: graph.version,
        node_id: graph
            .execution_nodes
            .contains_key(&NodeId::new("NODE-CRITIQUE-VISUAL"))
            .then(|| NodeId::new("NODE-CRITIQUE-VISUAL")),
        req_ids: all_reqs.clone(),
        verif_id: VerifId::new("VERIF-VISUAL"),
        validator_id: "visual_critique_12d".into(),
        command_argv: vec![
            req.node_program.clone(),
            req.runner_script.to_string_lossy().into_owned(),
        ],
        verdict: vis_verdict,
        exit_code: Some(if passed { 0 } else { 1 }),
        timed_out: false,
        duration_ms: 0,
        tree_snapshot_sha256: Some(current_snapshot.tree_sha256.clone()),
        file_hashes: Default::default(),
        output_excerpt: format!(
            "visual_critique iter={}/{} metrics={} critical={} major={} minor={} spawned={}",
            iteration,
            max_iterations,
            critique_report.page_metrics.len(),
            critical_count,
            major_count,
            minor_count,
            spawned_tasks.len()
        ),
        failure_detail: if passed {
            None
        } else {
            Some(format!(
                "visual critique iter {} found {} critical and {} major findings",
                iteration, critical_count, major_count
            ))
        },
        recorded_at: Utc::now(),
        freshness: vis_fresh,
        prev_hash: None,
        record_hash: String::new(),
    };
    let visual_evidence = append_anchored_evidence(config, store, vis_rec).await?;

    // Keep VERIF-BROWSER aligned with graph.version when visual critique bumps graph version!
    let mut func_rec = browser_outcome.functional_evidence.clone();
    func_rec.id = EvidenceId::generate();
    func_rec.graph_version = graph.version;
    func_rec.tree_snapshot_sha256 = Some(current_snapshot.tree_sha256.clone());
    func_rec.recorded_at = Utc::now();
    func_rec.prev_hash = None;
    func_rec.record_hash = String::new();
    let functional_evidence = append_anchored_evidence(config, store, func_rec).await?;

    if let Some(vb) = graph
        .verification_nodes
        .get_mut(&VerifId::new("VERIF-BROWSER"))
    {
        vb.freshness = if functional_evidence.verdict == EvidenceVerdict::Pass {
            EvidenceFreshness::Fresh
        } else {
            EvidenceFreshness::Stale
        };
        vb.latest_evidence_id = Some(functional_evidence.id.clone());
    }
    if let Some(vv) = graph
        .verification_nodes
        .get_mut(&VerifId::new("VERIF-VISUAL"))
    {
        vv.freshness = vis_fresh;
        vv.latest_evidence_id = Some(visual_evidence.id.clone());
    }

    store
        .save_graph_snapshot(
            &graph,
            if spawned_tasks.is_empty() {
                None
            } else {
                Some(GraphMutationKind::InsertDynamicRecoveryTask)
            },
            &format!("recorded visual critique iteration {}", iteration),
        )
        .await?;

    Ok(VisualCritiqueOutcome {
        report: critique_report,
        browser_report: browser_outcome.report,
        functional_evidence,
        visual_evidence,
        spawned_tasks,
    })
}

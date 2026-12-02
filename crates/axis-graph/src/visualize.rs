use crate::validator::topological_execution_order;
use axis_core::{GraphDimension, Result, UnifiedGraph};
use std::fmt::Write;

/// Render an ASCII overview of all 5 graph dimensions and execution topology.
pub fn render_ascii(graph: &UnifiedGraph) -> Result<String> {
    let mut out = String::new();
    writeln!(
        out,
        "AXIS Unified Graph v{} (run: {})",
        graph.version, graph.run_id
    )
    .ok();
    writeln!(
        out,
        "  Dimensions: requirements={} | context={} | execution={} | verification={} | edges={}",
        graph.requirements.len(),
        graph.context_items.len(),
        graph.execution_nodes.len(),
        graph.verification_nodes.len(),
        graph.edges.len()
    )
    .ok();
    if let (Some(intel), Some(arch), Some(design)) = (
        &graph.intelligence,
        &graph.architecture,
        &graph.design_contract,
    ) {
        writeln!(
            out,
            "  V2 Intelligence: category='{}' | entities={} | routes={} | design_pages={}",
            intel.application_category,
            intel.entities.len(),
            arch.routes.len(),
            design.pages.len()
        )
        .ok();
    }
    writeln!(out, "\n[Execution Order]").ok();
    for nid in topological_execution_order(graph)? {
        if let Some(node) = graph.execution_nodes.get(&nid) {
            writeln!(
                out,
                "  {} [{} / {}] {} (reqs: {})",
                node.id,
                node.kind,
                node.state,
                node.title,
                if node.req_ids.is_empty() {
                    "-".to_string()
                } else {
                    node.req_ids
                        .iter()
                        .map(|r| r.as_str())
                        .collect::<Vec<_>>()
                        .join(",")
                }
            )
            .ok();
        }
    }
    writeln!(out, "\n[Verification Nodes]").ok();
    for v in graph.verification_nodes.values() {
        writeln!(
            out,
            "  {} [{:?}] {} (reqs: {})",
            v.id,
            v.freshness,
            v.title,
            v.req_ids
                .iter()
                .map(|r| r.as_str())
                .collect::<Vec<_>>()
                .join(",")
        )
        .ok();
    }
    Ok(out)
}

/// Render a Mermaid `flowchart TD` visualizing execution dependencies and verification links.
pub fn render_mermaid(graph: &UnifiedGraph) -> String {
    let mut out = String::from("flowchart TD\n");
    for node in graph.execution_nodes.values() {
        let label = node.title.replace('"', "'");
        writeln!(
            out,
            "    {}[\"{} [{} / {}]: {}\"]",
            sanitize_id(node.id.as_str()),
            node.id,
            node.kind,
            node.state,
            label
        )
        .ok();
    }
    for edge in &graph.edges {
        if edge.from_dimension == GraphDimension::Execution
            && edge.to_dimension == GraphDimension::Execution
        {
            writeln!(
                out,
                "    {} -->|{:?}| {}",
                sanitize_id(&edge.to),
                edge.relation,
                sanitize_id(&edge.from)
            )
            .ok();
        }
    }
    out
}

fn sanitize_id(raw: &str) -> String {
    raw.chars()
        .map(|c| if c.is_alphanumeric() { c } else { '_' })
        .collect()
}

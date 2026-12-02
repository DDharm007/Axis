use crate::scheduler::{node_prerequisites, ready_nodes, refresh_readiness};
use crate::state_machine::RuntimeEngine;
use axis_core::{
    sha256_canonical, AxisError, ComponentHierarchyItem, DataEntitySpec, EvidenceFreshness,
    ExecutionMode, ExecutionNode, FrontendIntelligenceProfile, GraphMutationKind, LifecyclePhase,
    NodeId, NodeKind, NodeState, PageQualityContract, ReqId, Requirement, Result, RunId,
    TransitionPermit, UnifiedGraph, VerifId,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};

/// Scoped contract handed to the host coding agent or local executor for one graph node.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskContract {
    pub run_id: RunId,
    pub node_id: NodeId,
    pub kind: NodeKind,
    pub mode: ExecutionMode,
    pub title: String,
    pub description: String,
    pub allowed_scope: Vec<String>,
    pub forbidden_scope: Vec<String>,
    pub req_ids: Vec<ReqId>,
    pub context_paths: Vec<String>,
    pub verification_ids: Vec<VerifId>,
    pub max_retries: u32,
    pub contract_sha256: String,
}

impl TaskContract {
    pub fn from_node(
        run_id: &RunId,
        mode: ExecutionMode,
        graph: &UnifiedGraph,
        node: &ExecutionNode,
    ) -> Result<Self> {
        let context_paths: Vec<String> = node
            .context_ids
            .iter()
            .filter_map(|cid| graph.context_items.get(cid).map(|c| c.path.clone()))
            .collect();
        let mut contract = Self {
            run_id: run_id.clone(),
            node_id: node.id.clone(),
            kind: node.kind,
            mode,
            title: node.title.clone(),
            description: node.description.clone(),
            allowed_scope: node.allowed_scope.clone(),
            forbidden_scope: node.forbidden_scope.clone(),
            req_ids: node.req_ids.clone(),
            context_paths,
            verification_ids: node.verification_ids.clone(),
            max_retries: node.max_retries,
            contract_sha256: String::new(),
        };
        contract.contract_sha256 = sha256_canonical(&contract)?;
        Ok(contract)
    }
}

/// Focused execution brief providing a coding agent only the requirements, page contracts,
/// component rules, data entities, and acceptance checks needed for one specific node.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FocusedTaskBrief {
    pub contract: TaskContract,
    pub upstream_dependencies: Vec<NodeId>,
    pub linked_requirements: Vec<Requirement>,
    pub frontend_intelligence: Option<FrontendIntelligenceProfile>,
    pub relevant_components: Vec<ComponentHierarchyItem>,
    pub relevant_pages: Vec<PageQualityContract>,
    pub data_entities: Vec<DataEntitySpec>,
    pub acceptance_conditions: Vec<String>,
}

impl FocusedTaskBrief {
    pub fn build(
        run_id: &RunId,
        mode: ExecutionMode,
        graph: &UnifiedGraph,
        node: &ExecutionNode,
    ) -> Result<Self> {
        let contract = TaskContract::from_node(run_id, mode, graph, node)?;
        let upstream_dependencies = node_prerequisites(graph, &node.id);

        let linked_requirements: Vec<Requirement> = node
            .req_ids
            .iter()
            .filter_map(|rid| graph.requirements.get(rid).cloned())
            .collect();

        let relevant_pages: Vec<PageQualityContract> = graph
            .page_quality_contracts
            .iter()
            .filter(|p| {
                p.implementation_node_id.as_ref() == Some(&node.id)
                    || p.verification_node_id.as_ref() == Some(&node.id)
                    || (!node.req_ids.is_empty()
                        && p.linked_requirements
                            .iter()
                            .any(|r| node.req_ids.contains(r)))
            })
            .cloned()
            .collect();

        let nid_str = node.id.as_str();
        let needed_comp_ids: Vec<String> = relevant_pages
            .iter()
            .flat_map(|p| p.component_requirements.iter().cloned())
            .collect();

        let relevant_components: Vec<ComponentHierarchyItem> = graph
            .component_hierarchy
            .as_ref()
            .map(|h| {
                h.layers_ordered
                    .iter()
                    .filter(|c| {
                        (nid_str == "NODE-DESIGN-TOKENS" && c.id == "COMP-TOKENS")
                            || (nid_str == "NODE-COMP-SHELL" && c.id == "COMP-SHELL")
                            || (nid_str == "NODE-COMP-PRIMITIVES" && c.id == "COMP-PRIMITIVES")
                            || (nid_str == "NODE-COMP-CHARTS" && c.id == "COMP-CHARTS")
                            || needed_comp_ids.contains(&c.id)
                            || nid_str == "NODE-CRITIQUE-VISUAL"
                    })
                    .cloned()
                    .collect()
            })
            .unwrap_or_default();

        let include_fe_profile = !relevant_pages.is_empty()
            || !relevant_components.is_empty()
            || nid_str.starts_with("NODE-DESIGN")
            || nid_str.starts_with("NODE-COMP")
            || nid_str.starts_with("NODE-PAGE")
            || nid_str == "NODE-CRITIQUE-VISUAL";

        let frontend_intelligence = if include_fe_profile {
            graph.frontend_intelligence.clone()
        } else {
            None
        };

        let data_entities = graph
            .architecture
            .as_ref()
            .map(|a| a.data_model.clone())
            .unwrap_or_default();

        let mut acceptance_conditions = Vec::new();
        for page in &relevant_pages {
            acceptance_conditions.extend(page.acceptance_conditions.clone());
        }
        for comp in &relevant_components {
            for anti in &comp.prohibited_antipatterns {
                acceptance_conditions.push(format!("Avoid anti-pattern [{}]: {}", comp.id, anti));
            }
        }
        for req in &linked_requirements {
            acceptance_conditions.push(format!("{} ({}): {}", req.id, req.title, req.text));
        }
        acceptance_conditions.sort();
        acceptance_conditions.dedup();

        Ok(Self {
            contract,
            upstream_dependencies,
            linked_requirements,
            frontend_intelligence,
            relevant_components,
            relevant_pages,
            data_entities,
            acceptance_conditions,
        })
    }
}

/// High-level execution orchestrator scheduling DAG tasks, enforcing contracts, and persisting checkpoints.
pub struct ExecutionCoordinator {
    pub runtime: RuntimeEngine,
}

impl ExecutionCoordinator {
    pub fn new(runtime: RuntimeEngine) -> Self {
        Self { runtime }
    }

    /// Refresh readiness on the latest graph and return the next runnable `TaskContract` (if any).
    pub async fn next_task(&self, run_id: &RunId) -> Result<Option<TaskContract>> {
        let run = self.runtime.store.get_run(run_id).await?;
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        let promoted = refresh_readiness(&mut graph);
        if !promoted.is_empty() {
            graph.version += 1;
            graph.created_at = Utc::now();
            self.runtime
                .store
                .save_graph_snapshot(&graph, None, "scheduler promoted ready nodes")
                .await?;
        }

        let ready = ready_nodes(&graph);
        let Some(next_id) = ready.into_iter().next() else {
            return Ok(None);
        };
        let node = &graph.execution_nodes[&next_id];
        Ok(Some(TaskContract::from_node(
            &run.id, run.mode, &graph, node,
        )?))
    }

    /// Transition a ready (or dependency-satisfied) node to `RUNNING` and record a checkpoint.
    pub async fn start_task(&self, run_id: &RunId, node_id: &NodeId) -> Result<TaskContract> {
        let run = self.runtime.store.get_run(run_id).await?;
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        refresh_readiness(&mut graph);

        let node = graph
            .execution_nodes
            .get_mut(node_id)
            .ok_or_else(|| AxisError::NotFound(format!("node {}", node_id)))?;

        if node.state == NodeState::Blocked {
            let prereqs = node_prerequisites(&graph, node_id);
            return Err(AxisError::InvalidNodeTransition {
                from: NodeState::Blocked.to_string(),
                to: NodeState::Running.to_string(),
                reason: format!(
                    "node {} is BLOCKED (prereqs: {:?}); resolve blocker before starting",
                    node_id, prereqs
                ),
            });
        }

        node.state = node.state.transition(
            NodeState::Running,
            node_id.as_str(),
            &TransitionPermit::Scheduler,
        )?;
        let node_clone = node.clone();

        graph.version += 1;
        graph.created_at = Utc::now();
        self.runtime
            .store
            .save_graph_snapshot(&graph, None, &format!("started task {}", node_id))
            .await?;

        if run.phase == LifecyclePhase::Plan {
            self.runtime
                .advance_phase(run_id, LifecyclePhase::Execute)
                .await?;
        }
        self.runtime
            .checkpoint(
                run_id,
                Some(node_id.clone()),
                None,
                &format!("started {}", node_id),
            )
            .await?;

        TaskContract::from_node(&run.id, run.mode, &graph, &node_clone)
    }

    /// Mark a `RUNNING` node `COMPLETED` (never `VERIFIED`), invalidate stale evidence when files changed,
    /// refresh downstream readiness, and persist a checkpoint.
    pub async fn complete_task(
        &self,
        run_id: &RunId,
        node_id: &NodeId,
        summary: &str,
        changed_files: &[String],
    ) -> Result<Vec<NodeId>> {
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        let node = graph
            .execution_nodes
            .get_mut(node_id)
            .ok_or_else(|| AxisError::NotFound(format!("node {}", node_id)))?;

        if node.state == NodeState::Pending || node.state == NodeState::Ready {
            return Err(AxisError::InvalidNodeTransition {
                from: node.state.to_string(),
                to: NodeState::Completed.to_string(),
                reason: "task must be started (RUNNING) before it can be completed".into(),
            });
        }

        node.state = node.state.transition(
            NodeState::Completed,
            node_id.as_str(),
            &TransitionPermit::Scheduler,
        )?;

        if !changed_files.is_empty() {
            for v in graph.verification_nodes.values_mut() {
                if v.freshness == EvidenceFreshness::Fresh {
                    v.freshness = EvidenceFreshness::Stale;
                }
            }
            for other in graph.execution_nodes.values_mut() {
                if other.state == NodeState::Verified {
                    other.state = other.state.transition(
                        NodeState::Completed,
                        other.id.as_str(),
                        &TransitionPermit::EvidenceInvalidated {
                            reason: format!("source files changed by {}", node_id),
                        },
                    )?;
                }
            }
            self.runtime.store.mark_evidence_stale(run_id).await?;
            self.runtime
                .store
                .record_observation(
                    run_id,
                    Some(node_id.as_str()),
                    "source_mutation",
                    &serde_json::json!({ "changed_files": changed_files }),
                )
                .await?;
        }

        let newly_ready = refresh_readiness(&mut graph);
        graph.version += 1;
        graph.created_at = Utc::now();
        self.runtime
            .store
            .save_graph_snapshot(
                &graph,
                if changed_files.is_empty() {
                    None
                } else {
                    Some(GraphMutationKind::InvalidateStaleEvidence)
                },
                &format!("completed {}: {}", node_id, summary),
            )
            .await?;

        self.runtime
            .checkpoint(
                run_id,
                Some(node_id.clone()),
                None,
                &format!("completed {}: {}", node_id, summary),
            )
            .await?;

        Ok(newly_ready)
    }

    /// Record explicit operator approval for a `Blocked` gate (such as `NODE-HUMAN-APPROVAL`),
    /// resolve it cleanly (`Blocked -> Ready -> Running -> Completed`), and unlock downstream nodes.
    pub async fn approve_node(
        &self,
        run_id: &RunId,
        node_id: &NodeId,
        note: &str,
    ) -> Result<Vec<NodeId>> {
        if note.trim().is_empty() {
            return Err(AxisError::InvalidNodeTransition {
                from: "BLOCKED".into(),
                to: "COMPLETED".into(),
                reason: "approval note cannot be empty".into(),
            });
        }
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        {
            let node = graph
                .execution_nodes
                .get_mut(node_id)
                .ok_or_else(|| AxisError::NotFound(format!("node {}", node_id)))?;
            if node.state == NodeState::Blocked {
                node.state = node.state.transition(
                    NodeState::Ready,
                    node_id.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
            }
            if node.state == NodeState::Ready {
                node.state = node.state.transition(
                    NodeState::Running,
                    node_id.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
            }
            if node.state == NodeState::Running {
                node.state = node.state.transition(
                    NodeState::Completed,
                    node_id.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
            }
        }

        self.runtime
            .store
            .record_observation(
                run_id,
                Some(node_id.as_str()),
                "human_approval",
                &serde_json::json!({ "note": note.trim() }),
            )
            .await?;

        let newly_ready = refresh_readiness(&mut graph);
        graph.version += 1;
        graph.created_at = Utc::now();
        self.runtime
            .store
            .save_graph_snapshot(
                &graph,
                None,
                &format!("approved {}: {}", node_id, note.trim()),
            )
            .await?;
        self.runtime
            .checkpoint(
                run_id,
                Some(node_id.clone()),
                None,
                &format!("approved {}: {}", node_id, note.trim()),
            )
            .await?;
        Ok(newly_ready)
    }

    /// Start all currently dependency-satisfied `Ready` non-audit nodes in parallel-safe batch.
    pub async fn start_all_ready(&self, run_id: &RunId) -> Result<Vec<TaskContract>> {
        let run = self.runtime.store.get_run(run_id).await?;
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        refresh_readiness(&mut graph);

        let candidate_ids: Vec<NodeId> = ready_nodes(&graph)
            .into_iter()
            .filter(|nid| {
                graph
                    .execution_nodes
                    .get(nid)
                    .is_some_and(|n| n.kind != NodeKind::FinalAudit)
            })
            .collect();

        if candidate_ids.is_empty() {
            return Ok(Vec::new());
        }

        let mut started_nodes = Vec::with_capacity(candidate_ids.len());
        for nid in &candidate_ids {
            if let Some(node) = graph.execution_nodes.get_mut(nid) {
                node.state = node.state.transition(
                    NodeState::Running,
                    nid.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
                started_nodes.push(node.clone());
            }
        }

        graph.version += 1;
        graph.created_at = Utc::now();
        self.runtime
            .store
            .save_graph_snapshot(
                &graph,
                None,
                &format!("started {} ready task(s)", started_nodes.len()),
            )
            .await?;

        if run.phase == LifecyclePhase::Plan {
            self.runtime
                .advance_phase(run_id, LifecyclePhase::Execute)
                .await?;
        }
        self.runtime
            .checkpoint(
                run_id,
                None,
                None,
                &format!("batch started {} node(s)", started_nodes.len()),
            )
            .await?;

        let mut contracts = Vec::with_capacity(started_nodes.len());
        for node in &started_nodes {
            contracts.push(TaskContract::from_node(&run.id, run.mode, &graph, node)?);
        }
        Ok(contracts)
    }

    /// Complete all currently `RUNNING` non-audit nodes, invalidate stale evidence if files changed,
    /// refresh downstream readiness, and record a single checkpoint.
    pub async fn complete_all_running(
        &self,
        run_id: &RunId,
        summary: &str,
        changed_files: &[String],
    ) -> Result<(Vec<NodeId>, Vec<NodeId>)> {
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        let running_ids: Vec<NodeId> = graph
            .execution_nodes
            .values()
            .filter(|n| n.state == NodeState::Running && n.kind != NodeKind::FinalAudit)
            .map(|n| n.id.clone())
            .collect();

        if running_ids.is_empty() {
            let newly = refresh_readiness(&mut graph);
            return Ok((Vec::new(), newly));
        }

        for nid in &running_ids {
            if let Some(node) = graph.execution_nodes.get_mut(nid) {
                node.state = node.state.transition(
                    NodeState::Completed,
                    nid.as_str(),
                    &TransitionPermit::Scheduler,
                )?;
            }
        }

        if !changed_files.is_empty() {
            for v in graph.verification_nodes.values_mut() {
                if v.freshness == EvidenceFreshness::Fresh {
                    v.freshness = EvidenceFreshness::Stale;
                }
            }
            for other in graph.execution_nodes.values_mut() {
                if other.state == NodeState::Verified {
                    other.state = other.state.transition(
                        NodeState::Completed,
                        other.id.as_str(),
                        &TransitionPermit::EvidenceInvalidated {
                            reason: "source files changed by batch completion".to_string(),
                        },
                    )?;
                }
            }
            self.runtime.store.mark_evidence_stale(run_id).await?;
            self.runtime
                .store
                .record_observation(
                    run_id,
                    None,
                    "source_mutation",
                    &serde_json::json!({ "changed_files": changed_files }),
                )
                .await?;
        }

        let newly_ready = refresh_readiness(&mut graph);
        graph.version += 1;
        graph.created_at = Utc::now();
        self.runtime
            .store
            .save_graph_snapshot(
                &graph,
                if changed_files.is_empty() {
                    None
                } else {
                    Some(GraphMutationKind::InvalidateStaleEvidence)
                },
                &format!("batch completed {} node(s): {}", running_ids.len(), summary),
            )
            .await?;

        self.runtime
            .checkpoint(
                run_id,
                None,
                None,
                &format!("batch completed {} node(s): {}", running_ids.len(), summary),
            )
            .await?;

        Ok((running_ids, newly_ready))
    }

    /// Build a focused execution brief for a single node (or all currently READY nodes).
    pub async fn focused_briefs(
        &self,
        run_id: &RunId,
        node_id: Option<&NodeId>,
        all_ready: bool,
    ) -> Result<Vec<FocusedTaskBrief>> {
        let run = self.runtime.store.get_run(run_id).await?;
        let mut graph = self.runtime.store.get_graph_snapshot(run_id, None).await?;
        refresh_readiness(&mut graph);

        let target_ids: Vec<NodeId> = if all_ready {
            ready_nodes(&graph)
        } else if let Some(nid) = node_id {
            if !graph.execution_nodes.contains_key(nid) {
                return Err(AxisError::NotFound(format!("node {}", nid)));
            }
            vec![nid.clone()]
        } else {
            ready_nodes(&graph).into_iter().take(1).collect()
        };

        let mut briefs = Vec::new();
        for nid in target_ids {
            if let Some(node) = graph.execution_nodes.get(&nid) {
                briefs.push(FocusedTaskBrief::build(&run.id, run.mode, &graph, node)?);
            }
        }
        Ok(briefs)
    }
}

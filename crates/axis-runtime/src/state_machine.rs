use axis_core::{
    sha256_str, AxisConfig, AxisError, CheckpointId, CheckpointRecord, ExecutionMode,
    ExecutionNode, GraphMutationKind, LifecyclePhase, NodeId, NodeState, PlanningMode,
    PromptRecord, Result, RunId, RunRecord, TransitionPermit, UnifiedGraph,
};
use chrono::Utc;
use std::collections::BTreeMap;

use crate::planner::{select_planning_mode, PlanningSignals};
use crate::store::AxisStore;

/// Deterministic runtime coordinator governing lifecycle, node transitions, and checkpoints.
pub struct RuntimeEngine {
    pub config: AxisConfig,
    pub store: AxisStore,
}

impl RuntimeEngine {
    pub fn new(config: AxisConfig, store: AxisStore) -> Self {
        Self { config, store }
    }

    /// Initialize a new run preserving the exact original prompt verbatim.
    pub async fn start_run(
        &self,
        raw_prompt: &str,
        source_label: &str,
        mode: ExecutionMode,
        signals: &PlanningSignals,
    ) -> Result<(RunRecord, PromptRecord)> {
        if raw_prompt.trim().is_empty() {
            return Err(AxisError::PromptPreservation(
                "cannot start a run with an empty user prompt".into(),
            ));
        }

        let run_id = RunId::generate();
        let now = Utc::now();
        let prompt_sha = sha256_str(raw_prompt);

        let prompt = PromptRecord {
            run_id: run_id.clone(),
            raw_text: raw_prompt.to_string(),
            sha256: prompt_sha.clone(),
            source_label: source_label.to_string(),
            captured_at: now,
        };

        let decision = select_planning_mode(signals);
        let run = RunRecord {
            id: run_id.clone(),
            repo_root: self.config.workspace_root.to_string_lossy().to_string(),
            phase: LifecyclePhase::Prompt,
            mode,
            planning_mode: decision.mode,
            planning_rationale: decision.rationale.clone(),
            current_graph_version: 0,
            prompt_sha256: prompt_sha,
            created_at: now,
            updated_at: now,
        };

        self.store.create_run(&run, &prompt).await?;

        let initial_graph = UnifiedGraph {
            run_id: run_id.clone(),
            version: 0,
            created_at: now,
            requirements: BTreeMap::new(),
            execution_nodes: BTreeMap::new(),
            context_items: BTreeMap::new(),
            verification_nodes: BTreeMap::new(),
            edges: Vec::new(),
            conflicts: Vec::new(),
            ambiguities: Vec::new(),
            intelligence: None,
            architecture: None,
            design_contract: None,
            browser_verification: None,
            frontend_intelligence: None,
            component_hierarchy: None,
            page_quality_contracts: Vec::new(),
            visual_critique: None,
        };
        self.store
            .save_graph_snapshot(&initial_graph, None, "initial empty run graph")
            .await?;

        Ok((run, prompt))
    }

    pub async fn advance_phase(&self, run_id: &RunId, target: LifecyclePhase) -> Result<RunRecord> {
        let mut run = self.store.get_run(run_id).await?;
        let next = run.phase.transition(target)?;
        self.store.update_run_phase(run_id, next).await?;
        run.phase = next;
        run.updated_at = Utc::now();
        Ok(run)
    }

    pub async fn transition_node(
        &self,
        run_id: &RunId,
        node_id: &NodeId,
        target: NodeState,
        permit: &TransitionPermit,
        reason: &str,
    ) -> Result<ExecutionNode> {
        let mut graph = self.store.get_graph_snapshot(run_id, None).await?;
        let node = graph
            .execution_nodes
            .get_mut(node_id)
            .ok_or_else(|| AxisError::NotFound(format!("node {}", node_id)))?;
        let next_state = node.state.transition(target, node_id.as_str(), permit)?;
        node.state = next_state;
        let cloned = node.clone();
        graph.version += 1;
        graph.created_at = Utc::now();
        self.store
            .save_graph_snapshot(
                &graph,
                Some(GraphMutationKind::InvalidateStaleEvidence),
                reason,
            )
            .await?;
        Ok(cloned)
    }

    pub async fn checkpoint(
        &self,
        run_id: &RunId,
        active_node_id: Option<NodeId>,
        tree_snapshot_sha256: Option<String>,
        summary: &str,
    ) -> Result<CheckpointRecord> {
        let run = self.store.get_run(run_id).await?;
        let chk = CheckpointRecord {
            id: CheckpointId::generate(),
            run_id: run.id,
            phase: run.phase,
            graph_version: run.current_graph_version,
            active_node_id,
            tree_snapshot_sha256,
            summary: summary.to_string(),
            created_at: Utc::now(),
        };
        self.store.save_checkpoint(&chk).await?;
        Ok(chk)
    }

    pub async fn update_planning(
        &self,
        run_id: &RunId,
        mode: PlanningMode,
        rationale: &str,
    ) -> Result<()> {
        self.store
            .update_run_planning(run_id, mode, rationale)
            .await
    }
}

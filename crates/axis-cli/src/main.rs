mod benchmark;
mod hooks;

use anyhow::{Context, Result};
use axis_core::{
    AgentId, AxisConfig, BudgetProfile, EvidenceVerdict, ExecutionMode, GraphMutationKind,
    LifecyclePhase, NodeId, RetryDelta, RunId, VerifId,
};
use axis_graph::{
    apply_graph_mutation, compile_unified_graph, render_ascii, render_mermaid, validate_graph,
    CompileInput, GraphMutationRequest,
};
use axis_repo::inspect_repository;
use axis_requirements::{analyze_prompt, analyze_prompt_intelligence};
use axis_runtime::{
    inspect_repository_incremental, observe_and_adapt, run_doctor, select_planning_mode, AxisStore,
    ExecutionCoordinator, PlanningSignals, RuntimeEngine, RuntimeObservation,
};
use axis_security::scope::normalize_tool_action;
use axis_security::{evaluate_action, PolicyInput};
use axis_verify::{
    acquire_file_lock, create_worktree, delegate_contract, execute_validator, release_run_locks,
    remove_worktree, run_completion_audit, verify_browser_application, verify_evidence_chain,
    verify_visual_iteration, BrowserVerifyRequest, ValidatorRunRequest, VisualCritiqueRequest,
};
use benchmark::{inspect_live_arms, run_deterministic_suite};
use clap::{Parser, Subcommand};
use hooks::{run_hook, HookEvent, HostKind};
use std::collections::BTreeSet;
use std::path::PathBuf;

#[derive(Parser)]
#[command(
    name = "axis",
    version = env!("CARGO_PKG_VERSION"),
    about = "AXIS — Graph-guided, requirement-traceable, adaptive coding-agent execution system"
)]
struct Cli {
    /// Emit machine-readable JSON output where supported
    #[arg(long, global = true)]
    json: bool,

    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Diagnose environment toolchains, SQLite runtime store, and host integration capabilities
    Doctor {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
    },
    /// Initialize .axis/ configuration and transactional SQLite database in a workspace
    Init {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long, default_value = "balanced")]
        budget: String,
    },
    /// Inspect repository languages, frameworks, dependencies, entry points, tests, instructions, and git state
    Inspect {
        #[arg(default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        incremental: bool,
    },
    /// Analyze a prompt file or prompt text into traceable requirements, constraints, ambiguities, and conflicts
    Analyze {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        prompt: Option<String>,
        #[arg(long)]
        prompt_file: Option<PathBuf>,
    },
    /// Compute adaptive planning mode and rationale from workspace/request signals
    Plan {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long, default_value_t = 1)]
        requirements: usize,
        #[arg(long, default_value_t = 0)]
        ambiguities: usize,
        #[arg(long, default_value_t = 0)]
        conflicts: usize,
        #[arg(long, default_value_t = 1)]
        fanout: usize,
        #[arg(long)]
        security: bool,
        #[arg(long)]
        destructive: bool,
        #[arg(long)]
        architectural: bool,
        #[arg(long)]
        read_only: bool,
        #[arg(long, default_value_t = 0)]
        repeated_failures: u32,
    },
    /// Start a new tracked execution run from an inline prompt or prompt file
    Run {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        prompt: Option<String>,
        #[arg(long)]
        prompt_file: Option<PathBuf>,
        #[arg(long, default_value = "implement")]
        mode: String,
        #[arg(long)]
        allowed_scope: Vec<String>,
        #[arg(long)]
        forbidden_scope: Vec<String>,
    },
    /// Inspect, validate, or evolve the five-dimension execution graph
    Graph {
        #[command(subcommand)]
        action: GraphCommands,
    },
    /// Schedule, start, and complete execution graph task nodes
    Task {
        #[command(subcommand)]
        action: TaskCommands,
    },
    /// Diagnose a runtime failure, guard against duplicate retries, and evolve the execution graph
    Recover {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        node_id: String,
        #[arg(long)]
        action: String,
        #[arg(long)]
        error: String,
        #[arg(long)]
        path: Vec<String>,
        #[arg(long)]
        diagnosis: Option<String>,
        #[arg(long)]
        strategy: Option<String>,
        #[arg(long)]
        context: Option<String>,
    },
    /// Execute owned validators, verify tree snapshots, and record hash-linked evidence
    Verify {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        verif_id: Option<String>,
        #[arg(long, default_value = "unit")]
        validator_id: String,
        #[arg(long)]
        node_id: Option<String>,
        #[arg(long, default_value_t = 120)]
        timeout_secs: u64,
        /// Explicit argv command to run (e.g. `-- cargo test`)
        #[arg(last = true)]
        command: Vec<String>,
    },
    /// Inspect the hash-linked evidence ledger and verify external anchor integrity
    Evidence {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        verify_chain: bool,
    },
    /// Run the completion gate audit checking coverage, freshness, failures, and ledger integrity
    Audit {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
    },
    /// Evaluate a tool call against scope, mode lock, shell safety, and duplicate-failure policy
    Guard {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        tool: String,
        #[arg(long, default_value = "{}")]
        args_json: String,
        #[arg(long, default_value = "implement")]
        mode: String,
        #[arg(long)]
        allowed_scope: Vec<String>,
        #[arg(long)]
        forbidden_scope: Vec<String>,
    },
    /// Handle host lifecycle hook stdin/stdout JSON payloads (antigravity, claude, codex, cursor)
    Hook {
        #[arg(long, value_enum, default_value_t = HostKind::Antigravity)]
        host: HostKind,
        #[arg(value_enum)]
        event: HookEvent,
        #[arg(long)]
        repo: Option<PathBuf>,
        #[arg(long)]
        mode: Option<String>,
    },
    /// Derive a scope-bounded multi-agent delegation contract and acquire SQLite file locks
    Delegate {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        node_id: String,
        #[arg(long)]
        agent_id: Option<String>,
        #[arg(long, default_value = "implement")]
        mode: String,
        #[arg(long)]
        allowed_scope: Vec<String>,
        #[arg(long)]
        req_id: Vec<String>,
        #[arg(long)]
        host_parallel: bool,
        #[arg(long, default_value_t = 8192)]
        token_budget: u64,
        #[arg(long)]
        worktree_dir: Option<PathBuf>,
        #[arg(long, default_value = "HEAD")]
        git_ref: String,
    },
    /// Manage isolated Git worktrees and SQLite multi-agent file locks
    Worktree {
        #[command(subcommand)]
        action: WorktreeCommands,
    },
    /// Run deterministic 30-task verification corpus or inspect live multi-arm runner status
    Benchmark {
        #[arg(long, default_value = "deterministic")]
        suite: String,
        #[arg(long, default_value = "benchmarks/tasks")]
        tasks_dir: PathBuf,
        #[arg(long)]
        worktree: bool,
        #[arg(long)]
        out: Option<PathBuf>,
    },
    /// Show current or specified run state, lifecycle phase, prompt digest, and checkpoints
    Status {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
    },
    /// Approve a blocked approval/ambiguity gate node and unlock downstream dependencies
    Approve {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long, default_value = "NODE-HUMAN-APPROVAL")]
        node_id: String,
        #[arg(long, default_value = "Approved by operator")]
        note: String,
    },
    /// Inspect or export the synthesized V2/V2.1 Frontend Intelligence, Component Hierarchy, and Design Contracts
    Architecture {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        out: Option<PathBuf>,
    },
    /// Run independent headless-browser functional & visual verification against the run's Design Contract
    VerifyBrowser {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        url: String,
        #[arg(long)]
        script: Option<PathBuf>,
        #[arg(long)]
        screenshots_dir: Option<PathBuf>,
        #[arg(long)]
        out: Option<PathBuf>,
        #[arg(long, default_value_t = 120)]
        timeout_secs: u64,
    },
    /// Run V2.1 multi-route visual capture, 12-dimension critique, and bounded corrective task generation
    VerifyVisual {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        url: String,
        #[arg(long)]
        script: Option<PathBuf>,
        #[arg(long)]
        iterations_dir: Option<PathBuf>,
        #[arg(long, default_value_t = 3)]
        max_iterations: u32,
        #[arg(long)]
        no_spawn_tasks: bool,
        #[arg(long, default_value_t = 120)]
        timeout_secs: u64,
    },
    /// Generate a run status and traceability summary report
    Report {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
    },
}

#[derive(Subcommand)]
enum GraphCommands {
    /// Validate acyclicity, requirement coverage, and verification invariants
    Validate {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
    },
    /// Render the unified graph in ascii, mermaid, or json format
    Show {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long, default_value = "ascii")]
        format: String,
    },
    /// Dynamically evolve the execution graph by inserting a prerequisite recovery node
    Evolve {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        target_node: String,
        #[arg(long)]
        title: String,
        #[arg(long)]
        reason: String,
        #[arg(long)]
        scope: Vec<String>,
    },
}

#[derive(Subcommand)]
enum TaskCommands {
    /// Fetch the next dependency-satisfied ready task contract
    Next {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
    },
    /// Transition ready task node(s) to RUNNING and create checkpoints
    Start {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        node_id: Option<String>,
        #[arg(long)]
        all_ready: bool,
    },
    /// Mark running task node(s) COMPLETED (never VERIFIED) and refresh downstream readiness
    Complete {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        node_id: Option<String>,
        #[arg(long)]
        all_running: bool,
        #[arg(long, default_value = "completed")]
        summary: String,
        #[arg(long)]
        changed: Vec<String>,
    },
    /// Emit a focused execution brief (relevant requirements, page contract, components, acceptance rules)
    Brief {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
        #[arg(long)]
        node_id: Option<String>,
        #[arg(long)]
        all_ready: bool,
    },
}

#[derive(Subcommand)]
enum WorktreeCommands {
    /// Create an isolated Git worktree for parallel subagent execution
    Create {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        dir: PathBuf,
        #[arg(long, default_value = "HEAD")]
        git_ref: String,
    },
    /// Remove an isolated Git worktree
    Remove {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        dir: PathBuf,
    },
    /// Release all SQLite file locks owned by a run
    ReleaseLocks {
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        #[arg(long)]
        run_id: Option<String>,
    },
}

fn resolve_repo(repo: PathBuf) -> PathBuf {
    let abs = std::fs::canonicalize(&repo).unwrap_or(repo);
    #[cfg(windows)]
    {
        let s = abs.to_string_lossy();
        if let Some(stripped) = s.strip_prefix(r"\\?\") {
            return PathBuf::from(stripped);
        }
    }
    abs
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .with_writer(std::io::stderr)
        .try_init()
        .ok();

    let cli = Cli::parse();
    match cli.command {
        Commands::Doctor { repo } => {
            let abs = resolve_repo(repo);
            let report = run_doctor(&abs);
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&report)?);
            } else {
                println!(
                    "AXIS v{} doctor — {}",
                    report.version, report.workspace_root
                );
                println!(
                    "  workspace initialized: {} | sqlite: {} | anchor_dir: {}",
                    report.axis_initialized, report.sqlite_db_exists, report.anchor_dir_configured
                );
                for tool in &report.tools {
                    let state = if tool.available { "FOUND" } else { "MISSING" };
                    let ver = tool.version_line.as_deref().unwrap_or("-");
                    println!("  tool {:<8} {:<8} {}", tool.name, state, ver);
                }
                for host in &report.host_capabilities {
                    println!(
                        "  host {:<12} cli={} mode={}",
                        host.host, host.cli_detected, host.enforcement_mode
                    );
                }
            }
        }
        Commands::Init { repo, budget } => {
            let abs = resolve_repo(repo);
            let mut config = AxisConfig::for_workspace(&abs);
            config.default_budget = match budget.to_ascii_lowercase().as_str() {
                "eco" => BudgetProfile::Eco,
                "deep" => BudgetProfile::Deep,
                "team" => BudgetProfile::Team,
                _ => BudgetProfile::Balanced,
            };
            std::fs::create_dir_all(&config.state_dir)?;
            let config_path = config.config_path();
            if !config_path.exists() {
                std::fs::write(&config_path, serde_json::to_string_pretty(&config)?)?;
            }
            let _store = AxisStore::open(&config).await?;
            let payload = serde_json::json!({
                "ok": true,
                "workspace_root": config.workspace_root,
                "state_dir": config.state_dir,
                "db_path": config.db_path(),
                "budget": config.default_budget,
            });
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&payload)?);
            } else {
                println!(
                    "Initialized AXIS workspace at {} (db: {})",
                    config.workspace_root.display(),
                    config.db_path().display()
                );
            }
        }
        Commands::Inspect { repo, incremental } => {
            let abs = resolve_repo(repo);
            let profile = if incremental {
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                inspect_repository_incremental(&abs, &store).await?
            } else {
                inspect_repository(&abs)?
            };
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&profile)?);
            } else {
                println!("Repository: {}", profile.root);
                println!("  languages: {:?}", profile.languages);
                println!(
                    "  package managers: {:?}",
                    profile.build_info.package_managers
                );
                println!("  frameworks: {:?}", profile.build_info.frameworks);
                println!("  entry points: {:?}", profile.entry_points);
                println!("  instructions: {:?}", profile.build_info.instruction_files);
                println!(
                    "  files indexed: {} (hits={}, reindexed={}, removed={})",
                    profile.incremental_stats.total_files,
                    profile.incremental_stats.cache_hits,
                    profile.incremental_stats.reindexed_files,
                    profile.incremental_stats.removed_files
                );
            }
        }
        Commands::Analyze {
            repo,
            prompt,
            prompt_file,
        } => {
            let abs = resolve_repo(repo);
            let raw_prompt = match (prompt, prompt_file) {
                (Some(p), _) => p,
                (None, Some(path)) => std::fs::read_to_string(&path)
                    .with_context(|| format!("failed reading prompt file {}", path.display()))?,
                (None, None) => anyhow::bail!("provide either --prompt or --prompt-file"),
            };
            let analysis = analyze_prompt(RunId::generate(), &raw_prompt, "cli-analyze")?;
            let intelligence = analyze_prompt_intelligence(&analysis);
            let signals = PlanningSignals {
                requirement_count: analysis.requirements.len(),
                ambiguity_count: analysis.ambiguities.len(),
                conflict_count: analysis.conflicts.len(),
                security_sensitive: analysis.requirements.iter().any(|r| {
                    r.text.to_ascii_lowercase().contains("security")
                        || r.text.to_ascii_lowercase().contains("auth")
                }),
                ..Default::default()
            };
            let decision = select_planning_mode(&signals);
            if cli.json {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&serde_json::json!({
                        "repo": abs,
                        "analysis": analysis,
                        "intelligence": intelligence,
                        "planning_decision": decision,
                    }))?
                );
            } else {
                println!(
                    "Prompt SHA-256: {} ({} requirements, {} ambiguities, {} conflicts)",
                    analysis.prompt.sha256,
                    analysis.requirements.len(),
                    analysis.ambiguities.len(),
                    analysis.conflicts.len()
                );
                for req in &analysis.requirements {
                    println!(
                        "  {} [{:?}/{:?}/{:?}] {}",
                        req.id, req.category, req.priority, req.extraction, req.text
                    );
                }
                if !analysis.conflicts.is_empty() {
                    println!("Conflicts:");
                    for c in &analysis.conflicts {
                        println!("  {} <-> {}: {}", c.left_req, c.right_req, c.reason);
                    }
                }
                println!(
                    "Recommended planning: {} ({})",
                    decision.mode, decision.rationale
                );
            }
        }
        Commands::Plan {
            repo,
            requirements,
            ambiguities,
            conflicts,
            fanout,
            security,
            destructive,
            architectural,
            read_only,
            repeated_failures,
        } => {
            let abs = resolve_repo(repo);
            let signals = PlanningSignals {
                requirement_count: requirements,
                ambiguity_count: ambiguities,
                conflict_count: conflicts,
                dependency_fanout: fanout,
                security_sensitive: security,
                destructive_risk: destructive,
                architectural_impact: architectural,
                read_only,
                repeated_failures,
                localized_single_file: fanout <= 1 && requirements <= 1,
                ..Default::default()
            };
            let decision = select_planning_mode(&signals);
            if cli.json {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&serde_json::json!({
                        "repo": abs,
                        "signals": signals,
                        "decision": decision,
                    }))?
                );
            } else {
                println!("Planning mode: {}", decision.mode);
                println!(
                    "Context depth: {} | Verification depth: {}",
                    decision.context_depth, decision.verification_depth
                );
                println!("Reason codes: {}", decision.reason_codes.join(", "));
                println!("Rationale: {}", decision.rationale);
            }
        }
        Commands::Run {
            repo,
            prompt,
            prompt_file,
            mode,
            allowed_scope,
            forbidden_scope,
        } => {
            let raw_prompt = match (prompt, prompt_file) {
                (Some(p), _) => p,
                (None, Some(path)) => std::fs::read_to_string(&path)
                    .with_context(|| format!("failed reading prompt file {}", path.display()))?,
                (None, None) => anyhow::bail!("provide either --prompt or --prompt-file"),
            };
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let repo_profile = inspect_repository_incremental(&abs, &store).await?;
            let temp_id = RunId::generate();
            let analysis = analyze_prompt(temp_id, &raw_prompt, "cli-run")?;
            let exec_mode = ExecutionMode::parse_fail_closed(&mode);
            let signals = PlanningSignals {
                requirement_count: analysis.requirements.len(),
                ambiguity_count: analysis.ambiguities.len(),
                conflict_count: analysis.conflicts.len(),
                repo_file_count: repo_profile.files.len(),
                dependency_fanout: repo_profile.files.len().min(10),
                security_sensitive: raw_prompt.to_ascii_lowercase().contains("security")
                    || raw_prompt.to_ascii_lowercase().contains("auth"),
                destructive_risk: exec_mode == ExecutionMode::Migration,
                read_only: exec_mode.is_read_only(),
                ..Default::default()
            };
            let decision = select_planning_mode(&signals);
            let max_retries = config.max_retries_per_node;
            let engine = RuntimeEngine::new(config, store);
            let (mut run, prompt_rec) = engine
                .start_run(&raw_prompt, "cli-run", exec_mode, &signals)
                .await?;
            let mut rebased_analysis = analysis;
            rebased_analysis.prompt.run_id = run.id.clone();
            let resolved_allowed = if allowed_scope.is_empty() {
                vec![".".into()]
            } else {
                allowed_scope
            };
            let compiled = compile_unified_graph(CompileInput {
                run_id: run.id.clone(),
                analysis: &rebased_analysis,
                repo_profile: &repo_profile,
                planning: &decision,
                mode: exec_mode,
                allowed_scope: resolved_allowed,
                forbidden_scope,
                max_retries,
            })?;
            engine
                .store
                .save_graph_snapshot(&compiled, None, "compiled initial five-dimension graph")
                .await?;
            run = engine
                .advance_phase(&run.id, LifecyclePhase::Analyze)
                .await?;
            run = engine
                .advance_phase(&run.id, LifecyclePhase::Requirements)
                .await?;
            run = engine.advance_phase(&run.id, LifecyclePhase::Graph).await?;
            run = engine.advance_phase(&run.id, LifecyclePhase::Plan).await?;
            if cli.json {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&serde_json::json!({
                        "run": run,
                        "prompt_sha256": prompt_rec.sha256,
                        "graph_version": compiled.version,
                        "requirements": compiled.requirements.len(),
                        "execution_nodes": compiled.execution_nodes.len(),
                        "verification_nodes": compiled.verification_nodes.len(),
                    }))?
                );
            } else {
                println!("Started AXIS run {}", run.id);
                println!(
                    "  phase: {} | mode: {:?} | planning: {} | graph: v{}",
                    run.phase, run.mode, run.planning_mode, compiled.version
                );
                println!("  prompt_sha256: {}", prompt_rec.sha256);
            }
        }
        Commands::Graph { action } => match action {
            GraphCommands::Validate { repo, run_id } => {
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let graph = store.get_graph_snapshot(&run.id, None).await?;
                let report = validate_graph(&graph)?;
                if cli.json {
                    println!("{}", serde_json::to_string_pretty(&report)?);
                } else {
                    println!(
                        "Graph v{} valid={} (nodes={}, edges={}, order_len={})",
                        graph.version,
                        report.valid,
                        report.node_count,
                        report.edge_count,
                        report.topological_order.len()
                    );
                }
            }
            GraphCommands::Show {
                repo,
                run_id,
                format,
            } => {
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let graph = store.get_graph_snapshot(&run.id, None).await?;
                match format.to_ascii_lowercase().as_str() {
                    "json" => println!("{}", serde_json::to_string_pretty(&graph)?),
                    "mermaid" => println!("{}", render_mermaid(&graph)),
                    _ => println!("{}", render_ascii(&graph)?),
                }
            }
            GraphCommands::Evolve {
                repo,
                run_id,
                target_node,
                title,
                reason,
                scope,
            } => {
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let mut graph = store.get_graph_snapshot(&run.id, None).await?;
                let ver = apply_graph_mutation(
                    &mut graph,
                    &GraphMutationRequest {
                        kind: GraphMutationKind::AddPrerequisiteTask,
                        target_node: Some(NodeId::new(target_node)),
                        title,
                        reason: reason.clone(),
                        new_scope: scope,
                        affected_requirements: Vec::new(),
                        validator_command: Vec::new(),
                    },
                )?;
                store
                    .save_graph_snapshot(&graph, ver.mutation_kind, &reason)
                    .await?;
                store.mark_evidence_stale(&run.id).await?;
                if cli.json {
                    println!("{}", serde_json::to_string_pretty(&ver)?);
                } else {
                    println!(
                        "Evolved graph to v{} (sha256: {}, affected_nodes: {})",
                        ver.version,
                        &ver.graph_sha256[..12],
                        ver.affected_nodes.len()
                    );
                }
            }
        },
        Commands::Task { action } => match action {
            TaskCommands::Next { repo, run_id } => {
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let coord = ExecutionCoordinator::new(RuntimeEngine::new(config, store));
                let next = coord.next_task(&run.id).await?;
                if cli.json {
                    println!("{}", serde_json::to_string_pretty(&next)?);
                } else if let Some(contract) = next {
                    println!(
                        "Next task: {} [{}] {}",
                        contract.node_id, contract.kind, contract.title
                    );
                } else {
                    println!("No ready tasks available (check blocked/pending or verify state).");
                }
            }
            TaskCommands::Start {
                repo,
                run_id,
                node_id,
                all_ready,
            } => {
                if !all_ready && node_id.is_none() {
                    anyhow::bail!("pass --node-id <ID> or --all-ready");
                }
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let coord = ExecutionCoordinator::new(RuntimeEngine::new(config, store));
                if all_ready {
                    let contracts = coord.start_all_ready(&run.id).await?;
                    if cli.json {
                        println!("{}", serde_json::to_string_pretty(&contracts)?);
                    } else {
                        println!("Started {} ready task node(s)", contracts.len());
                        for c in &contracts {
                            println!(
                                "  {} ({}) [contract: {}]",
                                c.node_id,
                                c.title,
                                &c.contract_sha256[..12]
                            );
                        }
                    }
                } else if let Some(nid) = node_id {
                    let contract = coord.start_task(&run.id, &NodeId::new(nid)).await?;
                    if cli.json {
                        println!("{}", serde_json::to_string_pretty(&contract)?);
                    } else {
                        println!(
                            "Started {} ({}) [contract: {}]",
                            contract.node_id,
                            contract.title,
                            &contract.contract_sha256[..12]
                        );
                    }
                }
            }
            TaskCommands::Complete {
                repo,
                run_id,
                node_id,
                all_running,
                summary,
                changed,
            } => {
                if !all_running && node_id.is_none() {
                    anyhow::bail!("pass --node-id <ID> or --all-running");
                }
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let coord = ExecutionCoordinator::new(RuntimeEngine::new(config, store));
                if all_running {
                    let (completed, newly_ready) = coord
                        .complete_all_running(&run.id, &summary, &changed)
                        .await?;
                    if cli.json {
                        println!(
                            "{}",
                            serde_json::to_string_pretty(&serde_json::json!({
                                "completed": completed,
                                "state": "COMPLETED",
                                "newly_ready": newly_ready,
                            }))?
                        );
                    } else {
                        println!(
                            "Completed {} running node(s) (state=COMPLETED; awaiting verification). Newly ready: {:?}",
                            completed.len(),
                            newly_ready
                        );
                    }
                } else if let Some(nid) = node_id {
                    let newly_ready = coord
                        .complete_task(&run.id, &NodeId::new(&nid), &summary, &changed)
                        .await?;
                    if cli.json {
                        println!(
                            "{}",
                            serde_json::to_string_pretty(&serde_json::json!({
                                "node_id": nid,
                                "state": "COMPLETED",
                                "newly_ready": newly_ready,
                            }))?
                        );
                    } else {
                        println!(
                            "Completed {} (state=COMPLETED; awaiting verification). Newly ready: {:?}",
                            nid, newly_ready
                        );
                    }
                }
            }
            TaskCommands::Brief {
                repo,
                run_id,
                node_id,
                all_ready,
            } => {
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                let coord = ExecutionCoordinator::new(RuntimeEngine::new(config, store));
                let target_nid = node_id.map(NodeId::new);
                let briefs = coord
                    .focused_briefs(&run.id, target_nid.as_ref(), all_ready)
                    .await?;
                if cli.json {
                    println!("{}", serde_json::to_string_pretty(&briefs)?);
                } else if briefs.is_empty() {
                    println!("No matching or ready tasks for focused brief.");
                } else {
                    for b in &briefs {
                        println!(
                            "[{}] {} | reqs={} pages={} components={} acceptance={}",
                            b.contract.node_id,
                            b.contract.title,
                            b.linked_requirements.len(),
                            b.relevant_pages.len(),
                            b.relevant_components.len(),
                            b.acceptance_conditions.len()
                        );
                        for p in &b.relevant_pages {
                            println!(
                                "  Page {} ({}): primary='{}'",
                                p.page_id, p.route, p.primary_action
                            );
                        }
                        for c in &b.relevant_components {
                            println!("  Component {} ({:?}): {}", c.id, c.layer, c.responsibility);
                        }
                    }
                }
            }
        },
        Commands::Recover {
            repo,
            run_id,
            node_id,
            action,
            error,
            path,
            diagnosis,
            strategy,
            context,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let runtime = RuntimeEngine::new(config, store);
            let has_delta = diagnosis.is_some() || strategy.is_some() || context.is_some();
            let retry_delta = if has_delta {
                Some(RetryDelta {
                    changed_diagnosis: diagnosis,
                    changed_context: context,
                    changed_strategy: strategy,
                    changed_parameters: None,
                    changed_dependencies: None,
                    changed_conditions: None,
                })
            } else {
                None
            };
            let outcome = observe_and_adapt(
                &runtime,
                &run.id,
                &RuntimeObservation {
                    node_id: NodeId::new(node_id),
                    action_summary: action,
                    error_output: error,
                    affected_paths: path,
                    retry_delta,
                },
            )
            .await?;
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&outcome)?);
            } else {
                println!(
                    "Recovered run {} -> graph v{} ({:?}, mode={})",
                    run.id,
                    outcome.graph_version.version,
                    outcome.diagnosis.proposed_mutation,
                    outcome.replanned_mode
                );
                println!("  root cause: {}", outcome.diagnosis.root_cause);
            }
        }
        Commands::Verify {
            repo,
            run_id,
            verif_id,
            validator_id,
            node_id,
            timeout_secs,
            command,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let graph = store.get_graph_snapshot(&run.id, None).await?;
            let target_verif = match verif_id {
                Some(v) => VerifId::new(v),
                None => graph
                    .verification_nodes
                    .keys()
                    .next()
                    .cloned()
                    .unwrap_or_else(|| VerifId::new("VERIF-001")),
            };
            let argv = if !command.is_empty() {
                command
            } else if let Some(vnode) = graph.verification_nodes.get(&target_verif) {
                if !vnode.command_argv.is_empty() {
                    vnode.command_argv.clone()
                } else {
                    anyhow::bail!(
                        "validator {} has no command configured; pass one after --",
                        target_verif
                    );
                }
            } else {
                anyhow::bail!("pass a validator command after --");
            };
            let req_ids = graph
                .verification_nodes
                .get(&target_verif)
                .map(|v| v.req_ids.clone())
                .unwrap_or_default();

            let ev = execute_validator(
                &config,
                &store,
                &ValidatorRunRequest {
                    run_id: run.id.clone(),
                    node_id: node_id.map(NodeId::new),
                    req_ids,
                    verif_id: target_verif,
                    validator_id,
                    command_argv: argv,
                    cwd_rel: ".".into(),
                    timeout_secs,
                },
            )
            .await?;

            if cli.json {
                println!("{}", serde_json::to_string_pretty(&ev)?);
            } else {
                println!(
                    "Validator {} -> {:?} (fresh={:?}, duration={}ms, hash={})",
                    ev.validator_id,
                    ev.verdict,
                    ev.freshness,
                    ev.duration_ms,
                    &ev.record_hash[..12.min(ev.record_hash.len())]
                );
            }
            if ev.verdict != EvidenceVerdict::Pass {
                std::process::exit(1);
            }
        }
        Commands::Evidence {
            repo,
            run_id,
            verify_chain,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let records = store.list_evidence(&run.id).await?;
            let chain = if verify_chain {
                Some(verify_evidence_chain(&config, &store, &run.id).await?)
            } else {
                None
            };
            if cli.json {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&serde_json::json!({
                        "run_id": run.id,
                        "records": records,
                        "chain_verification": chain,
                    }))?
                );
            } else {
                println!(
                    "Evidence ledger for {} ({} record(s))",
                    run.id,
                    records.len()
                );
                for r in &records {
                    println!(
                        "  {} [{}] {:?} ({:?}) hash={}",
                        r.id,
                        r.validator_id,
                        r.verdict,
                        r.freshness,
                        &r.record_hash[..12.min(r.record_hash.len())]
                    );
                }
                if let Some(c) = &chain {
                    println!(
                        "  chain_valid={} anchor_matched={} ({})",
                        c.valid, c.anchor_matched, c.reason
                    );
                }
            }
            if let Some(c) = chain {
                if !c.valid {
                    std::process::exit(1);
                }
            }
        }
        Commands::Audit { repo, run_id } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let outcome = run_completion_audit(&config, &store, &run.id).await?;
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&outcome)?);
            } else {
                println!(
                    "AXIS Audit {} — passed={} (verified_reqs={}/{})",
                    outcome.run_id,
                    outcome.passed,
                    outcome.coverage.verified_requirements,
                    outcome.coverage.total_requirements
                );
                for b in &outcome.blockers {
                    println!("  BLOCKER: {b}");
                }
                for u in &outcome.unverified_disclosures {
                    println!("  UNVERIFIED: {u}");
                }
            }
            if !outcome.passed {
                std::process::exit(1);
            }
        }
        Commands::Guard {
            repo,
            tool,
            args_json,
            mode,
            allowed_scope,
            forbidden_scope,
        } => {
            let abs = resolve_repo(repo);
            let parsed_args: serde_json::Value =
                serde_json::from_str(&args_json).unwrap_or_else(|_| serde_json::json!({}));
            let action = normalize_tool_action(&tool, &parsed_args);
            let exec_mode = ExecutionMode::parse_fail_closed(&mode);
            let reads = BTreeSet::new();
            let failed = BTreeSet::new();
            let decision = evaluate_action(
                &action,
                &PolicyInput {
                    mode: exec_mode,
                    workspace_root: &abs,
                    allowed_scope: &allowed_scope,
                    forbidden_scope: &forbidden_scope,
                    read_paths: &reads,
                    failed_fingerprints: &failed,
                    action_fingerprint: "",
                },
            );
            println!("{}", serde_json::to_string_pretty(&decision)?);
        }
        Commands::Hook {
            host,
            event,
            repo,
            mode,
        } => {
            let code = run_hook(host, event, repo, mode).await?;
            if code != 0 {
                std::process::exit(code);
            }
        }
        Commands::Delegate {
            repo,
            run_id,
            node_id,
            agent_id,
            mode,
            allowed_scope,
            req_id,
            host_parallel,
            token_budget,
            worktree_dir,
            git_ref,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let graph = store.get_graph_snapshot(&run.id, None).await?;
            let nid = NodeId::new(node_id);
            let node = graph.execution_nodes.get(&nid);
            let parent_allowed: Vec<String> = node
                .map(|n| n.allowed_scope.clone())
                .filter(|s| !s.is_empty())
                .or_else(|| {
                    graph
                        .execution_nodes
                        .get(&NodeId::new("NODE-COND-SCOPE"))
                        .map(|n| n.allowed_scope.clone())
                })
                .unwrap_or_default();
            let parent_forbidden: Vec<String> = graph
                .execution_nodes
                .get(&NodeId::new("NODE-COND-SCOPE"))
                .map(|n| n.forbidden_scope.clone())
                .unwrap_or_default();
            let parent_reqs: Vec<_> = graph.requirements.keys().cloned().collect();
            let child_reqs: Vec<_> = if req_id.is_empty() {
                node.map(|n| n.req_ids.clone()).unwrap_or_default()
            } else {
                req_id.into_iter().map(axis_core::ReqId::new).collect()
            };
            let child_mode = ExecutionMode::parse_fail_closed(&mode);
            let mut item = delegate_contract(
                &run.id,
                &nid,
                run.mode,
                child_mode,
                &parent_allowed,
                &parent_forbidden,
                &allowed_scope,
                &parent_reqs,
                &child_reqs,
                &abs,
                host_parallel,
                token_budget,
            )?;
            if let Some(id) = agent_id {
                item.agent_id = AgentId::new(id);
            }
            if !item.advisory_only {
                for path in &item.allowed_scope {
                    acquire_file_lock(&store, &run.id, &item.agent_id, path, &abs).await?;
                }
            }
            if let Some(wt_dir) = worktree_dir {
                let wt_abs = if wt_dir.is_absolute() {
                    wt_dir
                } else {
                    abs.join(wt_dir)
                };
                let created = create_worktree(&abs, &wt_abs, &git_ref)?;
                item.worktree_path = Some(created.to_string_lossy().to_string());
            }
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&item)?);
            } else {
                println!(
                    "Delegated {} ({}) -> {} [{}] mode={:?} scope={:?}",
                    item.agent_id,
                    item.execution_mode_label,
                    item.node_id,
                    if item.advisory_only {
                        "advisory"
                    } else {
                        "scoped-write"
                    },
                    item.mode,
                    item.allowed_scope
                );
            }
        }
        Commands::Worktree { action } => match action {
            WorktreeCommands::Create { repo, dir, git_ref } => {
                let abs = resolve_repo(repo);
                let wt_abs = if dir.is_absolute() {
                    dir
                } else {
                    abs.join(dir)
                };
                let created = create_worktree(&abs, &wt_abs, &git_ref)?;
                if cli.json {
                    println!(
                        "{}",
                        serde_json::to_string_pretty(&serde_json::json!({
                            "ok": true,
                            "worktree": created,
                        }))?
                    );
                } else {
                    println!("Created worktree at {}", created.display());
                }
            }
            WorktreeCommands::Remove { repo, dir } => {
                let abs = resolve_repo(repo);
                let wt_abs = if dir.is_absolute() {
                    dir
                } else {
                    abs.join(dir)
                };
                remove_worktree(&abs, &wt_abs)?;
                if cli.json {
                    println!(
                        "{}",
                        serde_json::to_string_pretty(&serde_json::json!({
                            "ok": true,
                            "removed": wt_abs,
                        }))?
                    );
                } else {
                    println!("Removed worktree at {}", wt_abs.display());
                }
            }
            WorktreeCommands::ReleaseLocks { repo, run_id } => {
                let abs = resolve_repo(repo);
                let config = AxisConfig::load_or_default(&abs)?;
                let store = AxisStore::open(&config).await?;
                let run = match run_id {
                    Some(id) => store.get_run(&RunId::new(id)).await?,
                    None => store
                        .get_latest_run()
                        .await?
                        .context("no runs recorded in this workspace")?,
                };
                release_run_locks(&store, &run.id).await?;
                if cli.json {
                    println!(
                        "{}",
                        serde_json::to_string_pretty(&serde_json::json!({
                            "ok": true,
                            "run_id": run.id,
                        }))?
                    );
                } else {
                    println!("Released all SQLite file locks for run {}", run.id);
                }
            }
        },
        Commands::Benchmark {
            suite,
            tasks_dir,
            worktree,
            out,
        } => match suite.to_ascii_lowercase().as_str() {
            "deterministic" => {
                let summary = run_deterministic_suite(&tasks_dir, worktree).await?;
                let payload = serde_json::to_string_pretty(&summary)?;
                if let Some(out_path) = &out {
                    if let Some(parent) = out_path.parent() {
                        std::fs::create_dir_all(parent)?;
                    }
                    std::fs::write(out_path, &payload)?;
                }
                if cli.json {
                    println!("{payload}");
                } else {
                    println!(
                            "AXIS v{} Deterministic Benchmark — {}/{} passed (total={}ms, median={}ms, reqs_mapped={}, security_probes={})",
                            summary.axis_version,
                            summary.passed_tasks,
                            summary.total_tasks,
                            summary.total_duration_ms,
                            summary.median_task_ms,
                            summary.total_requirements_mapped,
                            summary.total_security_probes_passed
                        );
                    for r in &summary.results {
                        if !r.passed {
                            println!(
                                "  FAIL {} ({}): {}",
                                r.id,
                                r.category,
                                r.failure.as_deref().unwrap_or("unknown")
                            );
                        }
                    }
                }
                if summary.failed_tasks > 0 {
                    std::process::exit(1);
                }
            }
            "arms" => {
                let status = inspect_live_arms(&tasks_dir)?;
                let payload = serde_json::to_string_pretty(&status)?;
                if let Some(out_path) = &out {
                    if let Some(parent) = out_path.parent() {
                        std::fs::create_dir_all(parent)?;
                    }
                    std::fs::write(out_path, &payload)?;
                }
                if cli.json {
                    println!("{payload}");
                } else {
                    println!("AXIS Live Multi-Arm Status: {}", status.status);
                    println!("  {}", status.note);
                    for arm in &status.arms {
                        println!(
                            "  - {} [{}]: {}/{} trials completed",
                            arm.label, arm.status, arm.completed_trials, arm.tasks_in_corpus
                        );
                    }
                }
            }
            other => anyhow::bail!(
                "unknown benchmark suite '{other}' (expected 'deterministic' or 'arms')"
            ),
        },
        Commands::Status { repo, run_id } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace; run `axis run` first")?,
            };
            let checkpoints = store.list_checkpoints(&run.id).await?;
            let evidence = store.list_evidence(&run.id).await?;
            let failures = store.list_failures(&run.id).await?;
            if cli.json {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&serde_json::json!({
                        "run": run,
                        "checkpoints": checkpoints.len(),
                        "evidence_records": evidence.len(),
                        "failure_records": failures.len(),
                    }))?
                );
            } else {
                println!("Run {} ({})", run.id, run.repo_root);
                println!(
                    "  phase: {} | planning: {} | graph_version: v{}",
                    run.phase, run.planning_mode, run.current_graph_version
                );
                println!(
                    "  checkpoints: {} | evidence: {} | failures: {}",
                    checkpoints.len(),
                    evidence.len(),
                    failures.len()
                );
            }
        }
        Commands::Approve {
            repo,
            run_id,
            node_id,
            note,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let coord = ExecutionCoordinator::new(RuntimeEngine::new(config, store));
            let newly_ready = coord
                .approve_node(&run.id, &NodeId::new(&node_id), &note)
                .await?;
            if cli.json {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&serde_json::json!({
                        "node_id": node_id,
                        "state": "VERIFIED",
                        "note": note,
                        "newly_ready": newly_ready,
                    }))?
                );
            } else {
                println!(
                    "Approved {} (state=VERIFIED). Newly ready: {:?}",
                    node_id, newly_ready
                );
            }
        }
        Commands::Architecture { repo, run_id, out } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let graph = store.get_graph_snapshot(&run.id, None).await?;
            let payload = serde_json::json!({
                "run_id": run.id,
                "graph_version": graph.version,
                "intelligence": graph.intelligence,
                "frontend_intelligence": graph.frontend_intelligence,
                "architecture": graph.architecture,
                "component_hierarchy": graph.component_hierarchy,
                "design_contract": graph.design_contract,
                "page_quality_contracts": graph.page_quality_contracts,
            });
            if let Some(out_path) = out {
                if let Some(parent) = out_path.parent() {
                    std::fs::create_dir_all(parent)?;
                }
                std::fs::write(&out_path, serde_json::to_string_pretty(&payload)?)?;
            }
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&payload)?);
            } else {
                let category = graph
                    .intelligence
                    .as_ref()
                    .map(|i| i.application_category.as_str())
                    .unwrap_or("Unknown");
                let pages = graph
                    .design_contract
                    .as_ref()
                    .map(|d| d.pages.len())
                    .unwrap_or(0);
                let routes = graph
                    .architecture
                    .as_ref()
                    .map(|a| a.routes.len())
                    .unwrap_or(0);
                println!(
                    "AXIS V2 Architecture ({}) — category='{}' routes={} pages={}",
                    run.id, category, routes, pages
                );
                if let Some(design) = &graph.design_contract {
                    for p in &design.pages {
                        println!("  [{}] {} ({}) — {}", p.id, p.name, p.route, p.purpose);
                    }
                }
            }
        }
        Commands::VerifyBrowser {
            repo,
            run_id,
            url,
            script,
            screenshots_dir,
            out,
            timeout_secs,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let runner_script = resolve_browser_script(script);
            let run_dir = config.run_dir(run.id.as_str());
            let cwd = std::env::current_dir()?;
            let abs_out = |p: PathBuf| if p.is_absolute() { p } else { cwd.join(p) };
            let shots = screenshots_dir
                .map(abs_out)
                .unwrap_or_else(|| run_dir.join("browser_screenshots"));
            let report_out = out
                .map(abs_out)
                .unwrap_or_else(|| run_dir.join("browser_report.json"));
            let outcome = verify_browser_application(
                &config,
                &store,
                &BrowserVerifyRequest {
                    run_id: run.id.clone(),
                    url,
                    runner_script,
                    node_program: "node".into(),
                    screenshots_dir: shots,
                    report_out,
                    timeout_secs,
                },
            )
            .await?;
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&outcome)?);
            } else {
                println!(
                    "Browser Verification -> passed={} pages={} critical={} major={} functional={:?} visual={:?}",
                    outcome.report.passed,
                    outcome.report.pages_checked.len(),
                    outcome.report.critical_defects,
                    outcome.report.major_defects,
                    outcome.functional_evidence.verdict,
                    outcome.visual_evidence.verdict
                );
            }
            if !outcome.report.passed
                || outcome.functional_evidence.verdict != EvidenceVerdict::Pass
                || outcome.visual_evidence.verdict != EvidenceVerdict::Pass
            {
                std::process::exit(1);
            }
        }
        Commands::VerifyVisual {
            repo,
            run_id,
            url,
            script,
            iterations_dir,
            max_iterations,
            no_spawn_tasks,
            timeout_secs,
        } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let runner_script = resolve_browser_script(script);
            let cwd = std::env::current_dir()?;
            let iters_dir = iterations_dir.map(|p| if p.is_absolute() { p } else { cwd.join(p) });
            let outcome = verify_visual_iteration(
                &config,
                &store,
                &VisualCritiqueRequest {
                    run_id: run.id.clone(),
                    url,
                    runner_script,
                    node_program: "node".into(),
                    iterations_dir: iters_dir,
                    max_iterations,
                    spawn_corrective_tasks: !no_spawn_tasks,
                    timeout_secs,
                },
            )
            .await?;
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&outcome)?);
            } else {
                println!(
                    "Visual Critique (iter {}/{}) -> passed={} critical={} major={} findings={} spawned_tasks={:?}",
                    outcome.report.current_iteration,
                    outcome.report.max_iterations,
                    outcome.report.passed,
                    outcome.report.unresolved_critical,
                    outcome.report.unresolved_major,
                    outcome.report.findings.len(),
                    outcome.spawned_tasks
                );
                for f in outcome.report.findings.iter().filter(|f| !f.resolved) {
                    println!(
                        "  [{}] {:?} ({} @ {}): {} -> {}",
                        f.id, f.dimension, f.route, f.viewport, f.observation, f.fix_guidance
                    );
                }
            }
            if !outcome.report.passed {
                std::process::exit(1);
            }
        }
        Commands::Report { repo, run_id } => {
            let abs = resolve_repo(repo);
            let config = AxisConfig::load_or_default(&abs)?;
            let store = AxisStore::open(&config).await?;
            let run = match run_id {
                Some(id) => store.get_run(&RunId::new(id)).await?,
                None => store
                    .get_latest_run()
                    .await?
                    .context("no runs recorded in this workspace")?,
            };
            let prompt = store.get_prompt(&run.id).await?;
            let graph = store.get_graph_snapshot(&run.id, None).await?;
            let evidence = store.list_evidence(&run.id).await?;
            let failures = store.list_failures(&run.id).await?;
            let payload = serde_json::json!({
                "version": env!("CARGO_PKG_VERSION"),
                "run": run,
                "prompt": {
                    "sha256": prompt.sha256,
                    "bytes": prompt.raw_text.len(),
                    "captured_at": prompt.captured_at,
                },
                "graph_summary": {
                    "version": graph.version,
                    "requirements": graph.requirements.len(),
                    "execution_nodes": graph.execution_nodes.len(),
                    "context_items": graph.context_items.len(),
                    "verification_nodes": graph.verification_nodes.len(),
                    "edges": graph.edges.len(),
                },
                "evidence_count": evidence.len(),
                "failure_count": failures.len(),
            });
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&payload)?);
            } else {
                println!(
                    "AXIS v{} Run Report — {}",
                    env!("CARGO_PKG_VERSION"),
                    run.id
                );
                println!("  phase: {} | planning: {}", run.phase, run.planning_mode);
                println!("  rationale: {}", run.planning_rationale);
                println!(
                    "  prompt_sha256: {} ({} bytes)",
                    prompt.sha256,
                    prompt.raw_text.len()
                );
                println!(
                    "  graph v{}: reqs={} exec={} ctx={} verif={} edges={}",
                    graph.version,
                    graph.requirements.len(),
                    graph.execution_nodes.len(),
                    graph.context_items.len(),
                    graph.verification_nodes.len(),
                    graph.edges.len(),
                );
            }
        }
    }
    Ok(())
}

fn resolve_browser_script(script: Option<PathBuf>) -> PathBuf {
    if let Some(s) = script {
        return s;
    }
    if let Ok(exe) = std::env::current_exe() {
        let candidate = exe
            .parent()
            .and_then(|p| p.parent())
            .and_then(|p| p.parent())
            .map(|root| root.join("scripts").join("browser_probe.mjs"));
        if let Some(found) = candidate.filter(|c| c.exists()) {
            return found;
        }
    }
    PathBuf::from("scripts/browser_probe.mjs")
}

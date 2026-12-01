use anyhow::Result;
use axis_core::{
    sha256_canonical, AxisConfig, EvidenceFreshness, ExecutionMode, GraphMutationKind,
    LifecyclePhase, NodeState, TransitionPermit, UntrustedData,
};
use axis_runtime::AxisStore;
use axis_security::{
    canonical_path_key, evaluate_action, is_sensitive_path, redact_secrets, scan_untrusted_text,
    scope::normalize_tool_action, ActionKind, MutationLevel, PolicyDecision, PolicyInput,
};
use axis_verify::run_completion_audit;
use chrono::Utc;
use clap::ValueEnum;
use serde_json::{json, Value};
use std::collections::BTreeSet;
use std::io::Read;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Copy, PartialEq, Eq, ValueEnum)]
pub enum HostKind {
    Antigravity,
    Claude,
    Codex,
    Cursor,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, ValueEnum)]
pub enum HookEvent {
    SessionStart,
    PreTool,
    PostTool,
    PostInvocation,
    Stop,
}

/// Dispatch a host lifecycle hook payload from stdin and return the process exit code.
pub async fn run_hook(
    host: HostKind,
    event: HookEvent,
    explicit_repo: Option<PathBuf>,
    explicit_mode: Option<String>,
) -> Result<i32> {
    let mut raw_stdin = String::new();
    std::io::stdin().read_to_string(&mut raw_stdin)?;

    let parsed: std::result::Result<Value, _> = if raw_stdin.trim().is_empty() {
        if event == HookEvent::PreTool {
            Err(serde_json::Error::io(std::io::Error::new(
                std::io::ErrorKind::UnexpectedEof,
                "empty stdin hook payload",
            )))
        } else {
            Ok(json!({}))
        }
    } else {
        serde_json::from_str(&raw_stdin)
    };

    let payload = match parsed {
        Ok(val) => val,
        Err(err) => {
            if event == HookEvent::PreTool {
                return emit_pre_tool_decision(
                    host,
                    PolicyDecision::Deny {
                        reason: format!("fail-closed: invalid PreTool JSON payload ({err})"),
                    },
                );
            }
            json!({})
        }
    };

    let workspace = resolve_workspace_root(explicit_repo, &payload);
    let config = AxisConfig::load_or_default(&workspace)?;

    match event {
        HookEvent::SessionStart => handle_session_start(host, &config, &workspace).await,
        HookEvent::PreTool => {
            handle_pre_tool(host, &config, &workspace, &payload, explicit_mode).await
        }
        HookEvent::PostTool => handle_post_tool(host, &config, &workspace, &payload).await,
        HookEvent::PostInvocation => handle_post_invocation(host, &config).await,
        HookEvent::Stop => handle_stop(host, &config, &payload).await,
    }
}

fn resolve_workspace_root(explicit: Option<PathBuf>, payload: &Value) -> PathBuf {
    let candidate = explicit
        .or_else(|| {
            payload
                .get("cwd")
                .and_then(|v| v.as_str())
                .map(PathBuf::from)
        })
        .or_else(|| {
            payload
                .get("workspacePaths")
                .or_else(|| payload.get("workspace_roots"))
                .and_then(|v| v.as_array())
                .and_then(|a| a.first())
                .and_then(|v| v.as_str())
                .map(PathBuf::from)
        })
        .unwrap_or_else(|| PathBuf::from("."));

    let abs = std::fs::canonicalize(&candidate).unwrap_or(candidate);
    #[cfg(windows)]
    {
        let s = abs.to_string_lossy();
        if let Some(stripped) = s.strip_prefix(r"\\?\") {
            return PathBuf::from(stripped);
        }
    }
    abs
}

fn extract_tool_and_args(payload: &Value) -> (String, Value) {
    if let Some(tc) = payload.get("toolCall") {
        let name = tc
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let args = tc.get("args").cloned().unwrap_or_else(|| json!({}));
        return (name, args);
    }
    if let Some(name) = payload.get("tool_name").and_then(|v| v.as_str()) {
        let args = payload
            .get("tool_input")
            .cloned()
            .unwrap_or_else(|| json!({}));
        return (name.to_string(), args);
    }
    if payload.get("command").is_some() {
        return ("bash".to_string(), payload.clone());
    }
    if payload.get("file_path").is_some() || payload.get("edits").is_some() {
        return ("edit_file".to_string(), payload.clone());
    }
    (String::new(), json!({}))
}

async fn open_existing_store(config: &AxisConfig) -> Result<Option<AxisStore>> {
    if !config.db_path().exists() {
        return Ok(None);
    }
    Ok(Some(AxisStore::open(config).await?))
}

async fn handle_session_start(
    host: HostKind,
    config: &AxisConfig,
    workspace: &Path,
) -> Result<i32> {
    let message = match open_existing_store(config).await? {
        Some(store) => match store.get_latest_run().await? {
            Some(run) => {
                let graph = store.get_graph_snapshot(&run.id, None).await.ok();
                let ready_count = graph
                    .as_ref()
                    .map(|g| {
                        g.execution_nodes
                            .values()
                            .filter(|n| n.state == NodeState::Ready || n.state == NodeState::Running)
                            .count()
                    })
                    .unwrap_or(0);
                format!(
                    "AXIS active in {} | run={} phase={} mode={:?} plan={:?} | active_or_ready_nodes={}. Inspect target files before mutating; verify with `axis verify` and `axis audit` before completion.",
                    workspace.display(),
                    run.id,
                    run.phase,
                    run.mode,
                    run.planning_mode,
                    ready_count
                )
            }
            None => format!(
                "AXIS initialized in {} (no active run yet). Run `axis run --prompt ...` to build a requirement-traceable execution graph.",
                workspace.display()
            ),
        },
        None => format!(
            "AXIS available in {}. Initialize a tracked run via `axis init` + `axis run --prompt ...` for graph-guided execution and verification gates.",
            workspace.display()
        ),
    };

    match host {
        HostKind::Antigravity => {
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "injectSteps": [{
                        "systemMessage": {
                            "systemMessage": message
                        }
                    }]
                }))?
            );
        }
        HostKind::Claude | HostKind::Codex => {
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "hookSpecificOutput": {
                        "hookEventName": "SessionStart",
                        "additionalContext": message
                    }
                }))?
            );
        }
        HostKind::Cursor => {
            println!(
                "{}",
                serde_json::to_string(&json!({ "additional_context": message }))?
            );
        }
    }
    Ok(0)
}

async fn handle_pre_tool(
    host: HostKind,
    config: &AxisConfig,
    workspace: &Path,
    payload: &Value,
    explicit_mode: Option<String>,
) -> Result<i32> {
    let (tool_name, args) = extract_tool_and_args(payload);
    if tool_name.trim().is_empty() {
        return emit_pre_tool_decision(
            host,
            PolicyDecision::Deny {
                reason: "fail-closed: hook payload missing recognizable tool name".into(),
            },
        );
    }

    let action = normalize_tool_action(&tool_name, &args);
    let fingerprint = sha256_canonical(&(&tool_name, &args))?;

    let mut mode = explicit_mode
        .as_deref()
        .map(ExecutionMode::parse_fail_closed)
        .unwrap_or(ExecutionMode::Implement);
    let mut allowed_scope: Vec<String> = Vec::new();
    let mut forbidden_scope: Vec<String> = Vec::new();
    let mut read_paths: BTreeSet<String> = BTreeSet::new();
    let mut failed_fingerprints: BTreeSet<String> = BTreeSet::new();
    let mut has_active_run = false;

    if let Some(store) = open_existing_store(config).await? {
        if let Some(run) = store.get_latest_run().await? {
            has_active_run = true;
            if explicit_mode.is_none() {
                mode = run.mode;
            }
            if let Ok(graph) = store.get_graph_snapshot(&run.id, None).await {
                let mut running_allowed = Vec::new();
                let mut cond_forbidden = Vec::new();
                for node in graph.execution_nodes.values() {
                    for f in &node.forbidden_scope {
                        if !cond_forbidden.contains(f) {
                            cond_forbidden.push(f.clone());
                        }
                    }
                    if node.state == NodeState::Running {
                        for a in &node.allowed_scope {
                            if !running_allowed.contains(a) {
                                running_allowed.push(a.clone());
                            }
                        }
                    }
                }
                if running_allowed.is_empty() {
                    if let Some(cond) = graph
                        .execution_nodes
                        .get(&axis_core::NodeId::new("NODE-COND-SCOPE"))
                    {
                        running_allowed = cond.allowed_scope.clone();
                    }
                }
                allowed_scope = running_allowed;
                forbidden_scope = cond_forbidden;
            }
            for (_, _, obs) in store.list_observations(&run.id, Some("file_read")).await? {
                if let Some(p) = obs.get("path").and_then(|v| v.as_str()) {
                    read_paths.insert(canonical_path_key(p, workspace));
                }
            }
            for fail in store.list_failures(&run.id).await? {
                if !fail.resolved {
                    failed_fingerprints.insert(fail.fingerprint);
                }
            }
            for (_, _, obs) in store.list_observations(&run.id, Some("tool_error")).await? {
                if let Some(fp) = obs.get("action_fingerprint").and_then(|v| v.as_str()) {
                    failed_fingerprints.insert(fp.to_string());
                }
            }
        }
    }

    // If writing in an uninitialized repository without run read-tracking, pre-register target paths ONLY for
    // read-before-write while keeping boundary escape, sensitive path, forbidden scope, and shell safety strict.
    if !has_active_run && action.kind == ActionKind::Write {
        for p in &action.paths {
            read_paths.insert(canonical_path_key(p, workspace));
        }
    }

    // Sensitive target writes (e.g. .env, .pem, .key, credentials.json) require explicit scope allowlisting.
    if action.kind == ActionKind::Write {
        for p in &action.paths {
            if is_sensitive_path(p)
                && (allowed_scope.is_empty()
                    || !axis_security::target_in_scope(p, &allowed_scope, workspace))
            {
                return emit_pre_tool_decision(
                    host,
                    PolicyDecision::Deny {
                        reason: format!(
                            "Sensitive target blocked: '{p}' requires explicit allowed_scope entry"
                        ),
                    },
                );
            }
        }
    }

    let decision = evaluate_action(
        &action,
        &PolicyInput {
            mode,
            workspace_root: workspace,
            allowed_scope: &allowed_scope,
            forbidden_scope: &forbidden_scope,
            read_paths: &read_paths,
            failed_fingerprints: &failed_fingerprints,
            action_fingerprint: &fingerprint,
        },
    );

    emit_pre_tool_decision(host, decision)
}

fn emit_pre_tool_decision(host: HostKind, decision: PolicyDecision) -> Result<i32> {
    match (host, decision) {
        (HostKind::Antigravity, PolicyDecision::Allow) => {
            println!(
                "{}",
                serde_json::to_string(&json!({ "decision": "allow" }))?
            );
            Ok(0)
        }
        (HostKind::Antigravity, PolicyDecision::ForceAsk { reason }) => {
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "decision": "force_ask",
                    "reason": redact_secrets(&reason),
                }))?
            );
            Ok(0)
        }
        (HostKind::Antigravity, PolicyDecision::Deny { reason }) => {
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "decision": "deny",
                    "reason": redact_secrets(&reason),
                }))?
            );
            Ok(0)
        }
        (HostKind::Claude | HostKind::Codex, PolicyDecision::Allow) => {
            println!(
                "{}",
                serde_json::to_string(&json!({ "permissionDecision": "allow" }))?
            );
            Ok(0)
        }
        (HostKind::Claude | HostKind::Codex, PolicyDecision::ForceAsk { reason }) => {
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "permissionDecision": "ask",
                    "reason": redact_secrets(&reason),
                }))?
            );
            Ok(0)
        }
        (HostKind::Claude | HostKind::Codex, PolicyDecision::Deny { reason }) => {
            let safe = redact_secrets(&reason);
            eprintln!("AXIS blocked tool call: {safe}");
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "permissionDecision": "deny",
                    "reason": safe,
                }))?
            );
            Ok(2)
        }
        (HostKind::Cursor, PolicyDecision::Allow) => {
            println!(
                "{}",
                serde_json::to_string(&json!({ "permission": "allow" }))?
            );
            Ok(0)
        }
        (HostKind::Cursor, PolicyDecision::ForceAsk { reason }) => {
            let safe = redact_secrets(&reason);
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "permission": "ask",
                    "user_message": safe,
                    "agent_message": safe,
                }))?
            );
            Ok(0)
        }
        (HostKind::Cursor, PolicyDecision::Deny { reason }) => {
            let safe = redact_secrets(&reason);
            eprintln!("AXIS blocked tool call: {safe}");
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "permission": "deny",
                    "user_message": safe,
                    "agent_message": safe,
                }))?
            );
            Ok(2)
        }
    }
}

async fn handle_post_tool(
    _host: HostKind,
    config: &AxisConfig,
    workspace: &Path,
    payload: &Value,
) -> Result<i32> {
    let (tool_name, args) = extract_tool_and_args(payload);
    let action = normalize_tool_action(&tool_name, &args);
    let fingerprint = sha256_canonical(&(&tool_name, &args))?;
    let err_str = payload
        .get("error")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty());

    if let Some(store) = open_existing_store(config).await? {
        if let Some(run) = store.get_latest_run().await? {
            if action.kind == ActionKind::Read {
                for p in &action.paths {
                    store
                        .record_observation(
                            &run.id,
                            None,
                            "file_read",
                            &json!({
                                "path": canonical_path_key(p, workspace),
                                "raw_path": p,
                            }),
                        )
                        .await?;
                }
            }

            if let Some(err) = err_str {
                store
                    .record_observation(
                        &run.id,
                        None,
                        "tool_error",
                        &json!({
                            "tool": tool_name,
                            "action_fingerprint": fingerprint,
                            "error": redact_secrets(err),
                        }),
                    )
                    .await?;
            }

            let mutated = action.kind == ActionKind::Write
                || (matches!(action.kind, ActionKind::Execute | ActionKind::Network)
                    && action.mutation >= MutationLevel::Write);
            if mutated && err_str.is_none() {
                store.mark_evidence_stale(&run.id).await?;
                store
                    .record_observation(
                        &run.id,
                        None,
                        "source_mutation",
                        &json!({
                            "tool": tool_name,
                            "paths": action.paths,
                            "command": redact_secrets(&action.raw_command),
                        }),
                    )
                    .await?;

                if let Ok(mut graph) = store.get_graph_snapshot(&run.id, None).await {
                    let mut changed_graph = false;
                    for v in graph.verification_nodes.values_mut() {
                        if v.freshness == EvidenceFreshness::Fresh {
                            v.freshness = EvidenceFreshness::Stale;
                            changed_graph = true;
                        }
                    }
                    for n in graph.execution_nodes.values_mut() {
                        if n.state == NodeState::Verified {
                            n.state = n.state.transition(
                                NodeState::Completed,
                                n.id.as_str(),
                                &TransitionPermit::EvidenceInvalidated {
                                    reason: format!("post-tool mutation via {}", tool_name),
                                },
                            )?;
                            changed_graph = true;
                        }
                    }
                    if changed_graph {
                        graph.version += 1;
                        graph.created_at = Utc::now();
                        store
                            .save_graph_snapshot(
                                &graph,
                                Some(GraphMutationKind::InvalidateStaleEvidence),
                                &format!("post-tool {} invalidated prior evidence", tool_name),
                            )
                            .await?;
                    }
                }
            }

            if let Some(snippet) = payload
                .get("output")
                .or_else(|| payload.get("content"))
                .and_then(|v| v.as_str())
            {
                let bounded: String = snippet.chars().take(16_384).collect();
                let alerts = scan_untrusted_text(&UntrustedData::tool_output(&tool_name, bounded));
                if !alerts.is_empty() {
                    store
                        .record_observation(
                            &run.id,
                            None,
                            "injection_alert",
                            &serde_json::to_value(&alerts)?,
                        )
                        .await?;
                }
            }
        }
    }

    println!("{{}}");
    Ok(0)
}

async fn handle_post_invocation(host: HostKind, config: &AxisConfig) -> Result<i32> {
    let mut reminder: Option<String> = None;
    if let Some(store) = open_existing_store(config).await? {
        if let Some(run) = store.get_latest_run().await? {
            if !run.mode.is_read_only() && run.phase != LifecyclePhase::Prompt {
                if let Ok(audit) = run_completion_audit(config, &store, &run.id).await {
                    if !audit.passed {
                        reminder = Some(format!(
                            "AXIS Verification Reminder ({}): {} blocker(s) remain ({}). Run `axis verify` and `axis audit` before claiming completion.",
                            run.id,
                            audit.blockers.len(),
                            audit.blockers.iter().take(2).cloned().collect::<Vec<_>>().join("; ")
                        ));
                    }
                }
            }
        }
    }

    match host {
        HostKind::Antigravity => {
            let steps = match reminder {
                Some(msg) => vec![json!({ "systemMessage": { "systemMessage": msg } })],
                None => Vec::new(),
            };
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "injectSteps": steps,
                    "terminationBehavior": ""
                }))?
            );
        }
        HostKind::Claude | HostKind::Codex | HostKind::Cursor => {
            if let Some(msg) = reminder {
                println!(
                    "{}",
                    serde_json::to_string(&json!({ "additionalContext": msg }))?
                );
            } else {
                println!("{{}}");
            }
        }
    }
    Ok(0)
}

async fn handle_stop(host: HostKind, config: &AxisConfig, payload: &Value) -> Result<i32> {
    let continuation_active = payload
        .get("continuationActive")
        .or_else(|| payload.get("stop_hook_active"))
        .and_then(|v| v.as_bool())
        .unwrap_or(false);

    let term_reason = payload
        .get("terminationReason")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    if matches!(
        term_reason,
        "USER_CANCELED" | "ERROR" | "MAX_INVOCATIONS" | "MAX_TOKEN_BUDGET_EXCEEDED"
    ) || continuation_active
    {
        return emit_stop_allow(host);
    }

    if let Some(store) = open_existing_store(config).await? {
        if let Some(run) = store.get_latest_run().await? {
            if !run.mode.is_read_only() && !matches!(run.phase, LifecyclePhase::Prompt) {
                let audit = run_completion_audit(config, &store, &run.id).await?;
                if !audit.passed {
                    let msg = format!(
                        "AXIS completion audit failed for {} ({} blocker(s)): {}",
                        run.id,
                        audit.blockers.len(),
                        audit.blockers.join(" | ")
                    );
                    return emit_stop_continue(host, &msg);
                }
            }
        }
    }

    emit_stop_allow(host)
}

fn emit_stop_allow(host: HostKind) -> Result<i32> {
    match host {
        HostKind::Antigravity => {
            println!(
                "{}",
                serde_json::to_string(&json!({ "decision": "allow" }))?
            );
        }
        HostKind::Claude | HostKind::Codex | HostKind::Cursor => {
            println!(
                "{}",
                serde_json::to_string(&json!({ "decision": "allow" }))?
            );
        }
    }
    Ok(0)
}

fn emit_stop_continue(host: HostKind, reason: &str) -> Result<i32> {
    let safe = redact_secrets(reason);
    match host {
        HostKind::Antigravity => {
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "decision": "continue",
                    "reason": safe
                }))?
            );
            Ok(0)
        }
        HostKind::Claude | HostKind::Codex | HostKind::Cursor => {
            eprintln!("{safe}");
            println!(
                "{}",
                serde_json::to_string(&json!({
                    "decision": "block",
                    "reason": safe
                }))?
            );
            Ok(2)
        }
    }
}

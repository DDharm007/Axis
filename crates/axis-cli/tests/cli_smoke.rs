use std::process::Command;
use tempfile::TempDir;

#[test]
fn cli_end_to_end_stage2_lifecycle() {
    let bin = env!("CARGO_BIN_EXE_axis");
    let dir = TempDir::new().unwrap();
    let repo = dir.path();

    let ver = Command::new(bin).arg("--version").output().unwrap();
    assert!(ver.status.success());
    let ver_str = String::from_utf8_lossy(&ver.stdout);
    assert!(
        ver_str.contains(env!("CARGO_PKG_VERSION")),
        "unexpected version: {ver_str}"
    );

    let init = Command::new(bin)
        .args(["--json", "init", "--repo"])
        .arg(repo)
        .output()
        .unwrap();
    assert!(
        init.status.success(),
        "init failed: {}",
        String::from_utf8_lossy(&init.stderr)
    );
    let init_json: serde_json::Value = serde_json::from_slice(&init.stdout).unwrap();
    assert_eq!(init_json["ok"], true);

    let doctor = Command::new(bin)
        .args(["--json", "doctor", "--repo"])
        .arg(repo)
        .output()
        .unwrap();
    assert!(doctor.status.success());
    let doc_json: serde_json::Value = serde_json::from_slice(&doctor.stdout).unwrap();
    assert_eq!(doc_json["axis_initialized"], true);
    assert_eq!(doc_json["sqlite_db_exists"], true);

    let run = Command::new(bin)
        .args(["--json", "run", "--repo"])
        .arg(repo)
        .args([
            "--prompt",
            "Fix token validation bug.\nDo not touch billing module.",
            "--mode",
            "implement",
        ])
        .output()
        .unwrap();
    assert!(run.status.success());
    let run_json: serde_json::Value = serde_json::from_slice(&run.stdout).unwrap();
    let run_id = run_json["run"]["id"].as_str().unwrap().to_string();

    let status = Command::new(bin)
        .args(["--json", "status", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .output()
        .unwrap();
    assert!(status.status.success());

    let report = Command::new(bin)
        .args(["--json", "report", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .output()
        .unwrap();
    assert!(report.status.success());
    let rep_json: serde_json::Value = serde_json::from_slice(&report.stdout).unwrap();
    assert_eq!(rep_json["version"], env!("CARGO_PKG_VERSION"));
    assert_eq!(rep_json["prompt"]["sha256"], run_json["prompt_sha256"]);

    let prompt_file = repo.join("request.md");
    std::fs::write(
        &prompt_file,
        "Add rate limiter in `src/limit.rs`.\nDo not modify `src/auth.rs`.\nVerify tests pass.",
    )
    .unwrap();
    let analyze = Command::new(bin)
        .args(["--json", "analyze", "--repo"])
        .arg(repo)
        .arg("--prompt-file")
        .arg(&prompt_file)
        .output()
        .unwrap();
    assert!(analyze.status.success());
    let analyze_json: serde_json::Value = serde_json::from_slice(&analyze.stdout).unwrap();
    assert_eq!(analyze_json["analysis"]["silent_drop_check_passed"], true);
    assert!(
        analyze_json["analysis"]["requirements"]
            .as_array()
            .unwrap()
            .len()
            >= 3
    );

    std::fs::create_dir_all(repo.join("src")).unwrap();
    std::fs::write(repo.join("src/limit.rs"), "pub fn check_rate() {}\n").unwrap();
    let inspect = Command::new(bin)
        .args(["--json", "inspect"])
        .arg(repo)
        .arg("--incremental")
        .output()
        .unwrap();
    assert!(inspect.status.success());
    let inspect_json: serde_json::Value = serde_json::from_slice(&inspect.stdout).unwrap();
    assert_eq!(inspect_json["languages"]["Rust"], 1);

    let g_val = Command::new(bin)
        .args(["--json", "graph", "validate", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .output()
        .unwrap();
    assert!(g_val.status.success());
    let g_val_json: serde_json::Value = serde_json::from_slice(&g_val.stdout).unwrap();
    assert_eq!(g_val_json["valid"], true);

    let g_show = Command::new(bin)
        .args(["graph", "show", "--format", "mermaid", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .output()
        .unwrap();
    assert!(g_show.status.success());
    assert!(String::from_utf8_lossy(&g_show.stdout).contains("flowchart TD"));

    let g_evolve = Command::new(bin)
        .args(["--json", "graph", "evolve", "--repo"])
        .arg(repo)
        .args([
            "--run-id",
            &run_id,
            "--target-node",
            "NODE-TASK-001",
            "--title",
            "Add config helper",
            "--reason",
            "Discovered missing helper",
        ])
        .output()
        .unwrap();
    assert!(g_evolve.status.success());
    let evolve_json: serde_json::Value = serde_json::from_slice(&g_evolve.stdout).unwrap();
    assert_eq!(evolve_json["version"], 2);

    let next_task = Command::new(bin)
        .args(["--json", "task", "next", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .output()
        .unwrap();
    assert!(next_task.status.success());
    let next_json: serde_json::Value = serde_json::from_slice(&next_task.stdout).unwrap();
    let next_id = next_json["node_id"].as_str().unwrap().to_string();
    assert_eq!(next_id, "NODE-CHK-START");

    let start_task = Command::new(bin)
        .args(["--json", "task", "start", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id, "--node-id", &next_id])
        .output()
        .unwrap();
    assert!(start_task.status.success());

    let complete_task = Command::new(bin)
        .args(["--json", "task", "complete", "--repo"])
        .arg(repo)
        .args([
            "--run-id",
            &run_id,
            "--node-id",
            &next_id,
            "--summary",
            "grounded",
        ])
        .output()
        .unwrap();
    assert!(complete_task.status.success());
    let comp_json: serde_json::Value = serde_json::from_slice(&complete_task.stdout).unwrap();
    assert_eq!(comp_json["state"], "COMPLETED");

    let recover = Command::new(bin)
        .args(["--json", "recover", "--repo"])
        .arg(repo)
        .args([
            "--run-id",
            &run_id,
            "--node-id",
            "NODE-TASK-001",
            "--action",
            "cargo test",
            "--error",
            "error: unresolved import foo",
        ])
        .output()
        .unwrap();
    assert!(
        recover.status.success(),
        "recover failed: {}",
        String::from_utf8_lossy(&recover.stderr)
    );
    let rec_json: serde_json::Value = serde_json::from_slice(&recover.stdout).unwrap();
    assert_eq!(rec_json["replanned_mode"], "REPLAN");

    let verify_cmd = if cfg!(windows) {
        vec!["--", "cmd", "/C", "echo ok"]
    } else {
        vec!["--", "sh", "-c", "echo ok"]
    };
    let verify = Command::new(bin)
        .args(["--json", "verify", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .args(&verify_cmd)
        .output()
        .unwrap();
    assert!(
        verify.status.success(),
        "verify failed: {}",
        String::from_utf8_lossy(&verify.stderr)
    );
    let ev_json: serde_json::Value = serde_json::from_slice(&verify.stdout).unwrap();
    assert_eq!(ev_json["verdict"], "PASS");

    let evidence = Command::new(bin)
        .args(["--json", "evidence", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id, "--verify-chain"])
        .output()
        .unwrap();
    assert!(evidence.status.success());
    let evid_json: serde_json::Value = serde_json::from_slice(&evidence.stdout).unwrap();
    assert_eq!(evid_json["chain_verification"]["valid"], true);

    let guard = Command::new(bin)
        .args(["guard", "--repo"])
        .arg(repo)
        .args([
            "--tool",
            "run_command",
            "--args-json",
            r#"{"CommandLine":"echo \"a;b\""}"#,
            "--mode",
            "plan",
        ])
        .output()
        .unwrap();
    assert!(guard.status.success());
    assert_eq!(
        serde_json::from_slice::<serde_json::Value>(&guard.stdout).unwrap(),
        serde_json::json!("allow")
    );
}

#[test]
fn cli_approve_and_batch_task_lifecycle_reaches_passing_audit() {
    let bin = env!("CARGO_BIN_EXE_axis");
    let dir = TempDir::new().unwrap();
    let repo = dir.path();

    assert!(Command::new(bin)
        .args(["init", "--repo"])
        .arg(repo)
        .status()
        .unwrap()
        .success());

    let run = Command::new(bin)
        .args(["--json", "run", "--repo"])
        .arg(repo)
        .args([
            "--prompt",
            "Create widget module.\nUse an appropriate layout pattern.",
            "--mode",
            "implement",
        ])
        .output()
        .unwrap();
    assert!(
        run.status.success(),
        "run failed: {}",
        String::from_utf8_lossy(&run.stderr)
    );
    let run_json: serde_json::Value = serde_json::from_slice(&run.stdout).unwrap();
    let run_id = run_json["run"]["id"].as_str().unwrap().to_string();

    // Approve ambiguity gate if present.
    let approve = Command::new(bin)
        .args(["--json", "approve", "--repo"])
        .arg(repo)
        .args([
            "--run-id",
            &run_id,
            "--node-id",
            "NODE-HUMAN-APPROVAL",
            "--note",
            "Use CSS grid layout",
        ])
        .output()
        .unwrap();
    assert!(
        approve.status.success(),
        "approve failed: {}",
        String::from_utf8_lossy(&approve.stderr)
    );

    // Drive graph waves via --all-ready / --all-running until no more ready tasks remain.
    for _ in 0..8 {
        let start = Command::new(bin)
            .args(["--json", "task", "start", "--repo"])
            .arg(repo)
            .args(["--run-id", &run_id, "--all-ready"])
            .output()
            .unwrap();
        assert!(start.status.success());
        let started: serde_json::Value = serde_json::from_slice(&start.stdout).unwrap();
        if started.as_array().is_none_or(|a| a.is_empty()) {
            break;
        }
        let complete = Command::new(bin)
            .args(["--json", "task", "complete", "--repo"])
            .arg(repo)
            .args([
                "--run-id",
                &run_id,
                "--all-running",
                "--summary",
                "wave completed",
            ])
            .output()
            .unwrap();
        assert!(complete.status.success());
    }

    let ok_cmd = if cfg!(windows) {
        vec!["--", "cmd", "/C", "echo verified"]
    } else {
        vec!["--", "sh", "-c", "echo verified"]
    };
    let verify = Command::new(bin)
        .args(["--json", "verify", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .args(&ok_cmd)
        .output()
        .unwrap();
    assert!(verify.status.success());

    let audit = Command::new(bin)
        .args(["--json", "audit", "--repo"])
        .arg(repo)
        .args(["--run-id", &run_id])
        .output()
        .unwrap();
    assert!(
        audit.status.success(),
        "audit did not pass: {}",
        String::from_utf8_lossy(&audit.stdout)
    );
    let audit_json: serde_json::Value = serde_json::from_slice(&audit.stdout).unwrap();
    assert_eq!(audit_json["passed"], true);
}

#[test]
fn cli_v2_architecture_synthesizes_entities_routes_and_design_contract() {
    let bin = env!("CARGO_BIN_EXE_axis");
    let dir = TempDir::new().unwrap();
    let repo = dir.path();

    assert!(Command::new(bin)
        .args(["init", "--repo"])
        .arg(repo)
        .status()
        .unwrap()
        .success());
    let prompt_path = repo.join("brief.txt");
    std::fs::write(
        &prompt_path,
        "Build ORBIT, a SaaS engineering operations platform using React, TypeScript, and Vite, with a command center, multiple workspaces, project management, Kanban boards, task table, roadmap, team workload, analytics, global search, and settings, tested in a real browser.",
    )
    .unwrap();

    let run = Command::new(bin)
        .args(["--json", "run", "--repo"])
        .arg(repo)
        .arg("--prompt-file")
        .arg(&prompt_path)
        .args(["--mode", "implement"])
        .output()
        .unwrap();
    assert!(run.status.success());

    let arch = Command::new(bin)
        .args(["--json", "architecture", "--repo"])
        .arg(repo)
        .output()
        .unwrap();
    assert!(
        arch.status.success(),
        "architecture failed: {}",
        String::from_utf8_lossy(&arch.stderr)
    );
    let arch_json: serde_json::Value = serde_json::from_slice(&arch.stdout).unwrap();
    let pages = arch_json["design_contract"]["pages"].as_array().unwrap();
    assert!(
        pages.len() >= 8,
        "expected >= 8 design contract pages, got {}",
        pages.len()
    );
    let entities = arch_json["intelligence"]["entities"].as_array().unwrap();
    assert!(!entities.is_empty());
}

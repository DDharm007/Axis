use std::process::Command;
use tempfile::TempDir;

#[test]
fn all_30_deterministic_benchmark_tasks_pass_end_to_end_and_invariants_hold() {
    let bin = env!("CARGO_BIN_EXE_axis");
    let workspace_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap();
    let tasks_dir = workspace_root.join("benchmarks/tasks");
    let out_dir = TempDir::new().unwrap();
    let out_file = out_dir.path().join("det_results.json");

    let run = Command::new(bin)
        .args([
            "--json",
            "benchmark",
            "--suite",
            "deterministic",
            "--tasks-dir",
        ])
        .arg(&tasks_dir)
        .arg("--out")
        .arg(&out_file)
        .output()
        .unwrap();

    assert!(
        run.status.success(),
        "axis benchmark deterministic failed:\nstdout: {}\nstderr: {}",
        String::from_utf8_lossy(&run.stdout),
        String::from_utf8_lossy(&run.stderr)
    );

    let report: serde_json::Value = serde_json::from_slice(&run.stdout).unwrap();
    assert_eq!(report["total_tasks"], 30);
    assert_eq!(report["passed_tasks"], 30, "failures: {report}");
    assert_eq!(report["failed_tasks"], 0);
    assert!(out_file.exists());
}

#[test]
fn live_arms_suite_honestly_reports_status_without_fabricating_numbers() {
    let bin = env!("CARGO_BIN_EXE_axis");
    let workspace_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap();
    let tasks_dir = workspace_root.join("benchmarks/tasks");

    let run = Command::new(bin)
        .args(["--json", "benchmark", "--suite", "arms", "--tasks-dir"])
        .arg(&tasks_dir)
        .output()
        .unwrap();

    assert!(run.status.success());
    let report: serde_json::Value = serde_json::from_slice(&run.stdout).unwrap();
    assert_eq!(report["suite"], "arms");
    assert_eq!(report["arms"].as_array().unwrap().len(), 3);
    for arm in report["arms"].as_array().unwrap() {
        assert_eq!(arm["completed_trials"], 0);
        assert_eq!(arm["tasks_in_corpus"], 30);
    }
}

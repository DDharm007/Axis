use axis_core::{sha256_canonical, AxisConfig, ExecutionMode, RunId};
use axis_graph::{compile_unified_graph, render_mermaid, validate_graph, CompileInput};
use axis_repo::inspect_repository;
use axis_requirements::analyze_prompt;
use axis_runtime::{select_planning_mode, PlanningSignals};
use axis_security::{classify_shell, evaluate_action, scope::normalize_tool_action, PolicyInput};
use axis_verify::capture_workspace_snapshot;
use criterion::{black_box, criterion_group, criterion_main, Criterion};
use serde_json::json;
use std::collections::BTreeSet;
use tempfile::TempDir;

fn build_sample_repo() -> TempDir {
    let dir = TempDir::new().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join("src")).unwrap();
    std::fs::write(
        root.join("Cargo.toml"),
        "[package]\nname = \"sample\"\nversion = \"0.1.0\"\nedition = \"2021\"\n",
    )
    .unwrap();
    for i in 0..25 {
        std::fs::write(
            root.join(format!("src/mod_{i}.rs")),
            format!("pub fn fn_{i}(x: i32) -> i32 {{ x + {i} }}\n"),
        )
        .unwrap();
    }
    std::fs::write(root.join("src/lib.rs"), "pub fn entry() -> bool { true }\n").unwrap();
    dir
}

fn bench_axis_hot_paths(c: &mut Criterion) {
    let prompt = "Implement token validation in `src/auth.rs`.\n\
                  Add rate limiting in `src/limit.rs` once `src/auth.rs` is updated.\n\
                  Must preserve compatibility with existing callers.\n\
                  Do not modify `src/billing.rs`.\n\
                  Ensure cargo test passes cleanly before reporting completion.";

    c.bench_function("analyze_prompt_multi_clause", |b| {
        b.iter(|| {
            let res =
                analyze_prompt(RunId::new("RUN-BENCH"), black_box(prompt), "criterion").unwrap();
            black_box(res.requirements.len())
        });
    });

    let repo_dir = build_sample_repo();
    let repo_root = repo_dir.path().to_path_buf();
    let profile = inspect_repository(&repo_root).unwrap();
    let analysis = analyze_prompt(RunId::new("RUN-BENCH"), prompt, "criterion").unwrap();
    let signals = PlanningSignals {
        requirement_count: analysis.requirements.len(),
        repo_file_count: profile.files.len(),
        security_sensitive: true,
        ..Default::default()
    };
    let decision = select_planning_mode(&signals);

    c.bench_function("inspect_repository_27_files", |b| {
        b.iter(|| {
            let prof = inspect_repository(black_box(&repo_root)).unwrap();
            black_box(prof.files.len())
        });
    });

    c.bench_function("compile_validate_render_five_dim_graph", |b| {
        b.iter(|| {
            let graph = compile_unified_graph(CompileInput {
                run_id: RunId::new("RUN-BENCH"),
                analysis: black_box(&analysis),
                repo_profile: black_box(&profile),
                planning: black_box(&decision),
                mode: ExecutionMode::Implement,
                allowed_scope: vec!["src/".into()],
                forbidden_scope: vec!["src/billing.rs".into()],
                max_retries: 3,
            })
            .unwrap();
            validate_graph(&graph).unwrap();
            let md = render_mermaid(&graph);
            black_box(md.len())
        });
    });

    let config = AxisConfig::for_workspace(&repo_root);
    let reads = BTreeSet::new();
    let failed = BTreeSet::new();
    let allowed = vec!["src/".to_string()];
    let forbidden = vec!["src/billing.rs".to_string()];
    c.bench_function("security_shell_and_scope_guard", |b| {
        b.iter(|| {
            let cls1 = classify_shell(black_box(r#"echo "a;b" && rg "foo|bar" src/"#));
            let cls2 = classify_shell(black_box("env LD_PRELOAD=/tmp/p.so sh -c 'rm -rf ..'"));
            let act = normalize_tool_action("edit_file", &json!({ "TargetFile": "src/auth.rs" }));
            let dec = evaluate_action(
                &act,
                &PolicyInput {
                    mode: ExecutionMode::Implement,
                    workspace_root: &config.workspace_root,
                    allowed_scope: &allowed,
                    forbidden_scope: &forbidden,
                    read_paths: &reads,
                    failed_fingerprints: &failed,
                    action_fingerprint: "fp-bench",
                },
            );
            black_box((cls1.mutation, cls2.mutation, dec))
        });
    });

    c.bench_function("capture_snapshot_and_canonical_hash", |b| {
        b.iter(|| {
            let snap = capture_workspace_snapshot(black_box(&repo_root)).unwrap();
            let digest = sha256_canonical(&snap).unwrap();
            black_box(digest)
        });
    });
}

criterion_group!(benches, bench_axis_hot_paths);
criterion_main!(benches);

use axis_core::RunId;
use axis_repo::{build_context_graph, inspect_repository, inspect_repository_with_cache};
use axis_requirements::analyze_prompt;
use tempfile::TempDir;

#[test]
fn detects_all_nine_priority_languages_and_manifests() {
    let dir = TempDir::new().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join("src")).unwrap();
    std::fs::create_dir_all(root.join("tests")).unwrap();

    std::fs::write(
        root.join("Cargo.toml"),
        "[package]\nname=\"demo\"\nversion=\"0.1.0\"\n[dependencies]\ntokio = \"1\"\n",
    )
    .unwrap();
    std::fs::write(
        root.join("package.json"),
        r#"{"dependencies":{"react":"18.0.0"},"scripts":{"test":"vitest"}}"#,
    )
    .unwrap();
    std::fs::write(
        root.join("pyproject.toml"),
        "[project]\ndependencies=[\"fastapi\",\"pytest\"]\n",
    )
    .unwrap();
    std::fs::write(
        root.join("go.mod"),
        "module demo\nrequire github.com/gin-gonic/gin v1.9.0\n",
    )
    .unwrap();
    std::fs::write(
        root.join("pom.xml"),
        "<project><artifactId>spring-boot-starter</artifactId></project>",
    )
    .unwrap();
    std::fs::write(
        root.join("app.csproj"),
        "<Project><PackageReference Include=\"xunit\" /></Project>",
    )
    .unwrap();
    std::fs::write(root.join("AGENTS.md"), "# Agent Rules\n").unwrap();

    std::fs::write(
        root.join("src/main.rs"),
        "use tokio::runtime;\npub fn boot_server() {}\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/app.ts"),
        "import React from 'react';\nexport function renderApp() {}\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/util.js"),
        "const x = require('./helper');\nexport function helperFn() {}\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/api.py"),
        "from fastapi import FastAPI\ndef create_app(): pass\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/server.go"),
        "import \"github.com/gin-gonic/gin\"\nfunc StartServer() {}\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/Main.java"),
        "import org.springframework.boot.*;\npublic class Main {}\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/engine.c"),
        "#include <stdio.h>\nint init_engine() { return 0; }\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/engine.cpp"),
        "#include \"engine.h\"\nclass EngineCore {};\n",
    )
    .unwrap();
    std::fs::write(
        root.join("src/Program.cs"),
        "using System;\npublic class Program {}\n",
    )
    .unwrap();
    std::fs::write(root.join("src/notes.sql"), "SELECT 1;\n").unwrap();
    std::fs::write(
        root.join("tests/test_api.py"),
        "import api\ndef test_create(): pass\n",
    )
    .unwrap();

    let profile = inspect_repository(root).unwrap();
    for expected in [
        "Rust",
        "TypeScript",
        "JavaScript",
        "Python",
        "Go",
        "Java",
        "C",
        "C++",
        "C#",
    ] {
        assert!(
            profile.languages.contains_key(expected),
            "missing language {expected}: {:?}",
            profile.languages
        );
    }

    assert!(profile
        .build_info
        .package_managers
        .contains(&"cargo".into()));
    assert!(profile.build_info.package_managers.contains(&"npm".into()));
    assert!(profile.build_info.package_managers.contains(&"go".into()));
    assert!(profile.build_info.frameworks.contains(&"Tokio".into()));
    assert!(profile.build_info.frameworks.contains(&"React".into()));
    assert!(profile
        .build_info
        .instruction_files
        .contains(&"AGENTS.md".into()));
    assert!(profile.entry_points.contains(&"src/main.rs".into()));

    let analysis = analyze_prompt(
        RunId::new("RUN-CTX"),
        "Update `boot_server` in `src/main.rs` and fix `create_app` in `src/api.py`.",
        "test",
    )
    .unwrap();
    let (ctx_items, edges) = build_context_graph(&profile, &analysis.requirements, 5);
    assert!(ctx_items.iter().any(|c| c.path == "src/main.rs"));
    assert!(ctx_items.iter().any(|c| c.path == "tests/test_api.py"));
    assert!(!edges.is_empty());
}

#[test]
fn cache_assisted_scan_skips_unchanged_and_reindexes_deltas() {
    let dir = TempDir::new().unwrap();
    let root = dir.path();
    std::fs::create_dir_all(root.join("src")).unwrap();
    let a = root.join("src/a.rs");
    let b = root.join("src/b.rs");
    std::fs::write(&a, "pub fn alpha() {}\n").unwrap();
    std::fs::write(&b, "pub fn beta() {}\n").unwrap();

    let (first, changed1) = inspect_repository_with_cache(root, &Default::default()).unwrap();
    assert_eq!(first.incremental_stats.total_files, 2);
    assert_eq!(changed1.len(), 2);

    let (second, changed2) = inspect_repository_with_cache(root, &first.files).unwrap();
    assert_eq!(second.incremental_stats.cache_hits, 2);
    assert!(changed2.is_empty());

    std::thread::sleep(std::time::Duration::from_millis(30));
    std::fs::write(&a, "pub fn alpha_v2() {}\n").unwrap();
    std::fs::remove_file(&b).unwrap();

    let (third, changed3) = inspect_repository_with_cache(root, &second.files).unwrap();
    assert_eq!(third.incremental_stats.total_files, 1);
    assert_eq!(third.incremental_stats.removed_files, 1);
    assert!(changed3.contains("src/a.rs"));
}

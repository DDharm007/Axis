use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::path::Path;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct DiscoveredBuildInfo {
    pub package_managers: Vec<String>,
    pub frameworks: Vec<String>,
    pub dependencies: Vec<String>,
    pub build_commands: Vec<Vec<String>>,
    pub test_commands: Vec<Vec<String>>,
    pub config_files: Vec<String>,
    pub instruction_files: Vec<String>,
}

pub fn discover_manifests(root: &Path, rel_paths: &[String]) -> DiscoveredBuildInfo {
    let mut pkg_mgrs = BTreeSet::new();
    let mut frameworks = BTreeSet::new();
    let mut deps = BTreeSet::new();
    let mut build_cmds: BTreeSet<Vec<String>> = BTreeSet::new();
    let mut test_cmds: BTreeSet<Vec<String>> = BTreeSet::new();
    let mut configs = BTreeSet::new();
    let mut instructions = BTreeSet::new();

    let path_set: BTreeSet<&str> = rel_paths.iter().map(String::as_str).collect();

    for rel in rel_paths {
        let lower = rel.to_ascii_lowercase();
        let file_name = Path::new(rel)
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();

        if matches!(
            file_name.as_str(),
            "agents.md"
                | "gemini.md"
                | "claude.md"
                | ".cursorrules"
                | "contributing.md"
                | "security.md"
        ) || lower.starts_with(".agents/")
            || lower.starts_with(".cursor/rules/")
        {
            instructions.insert(rel.clone());
        }

        if matches!(
            file_name.as_str(),
            "cargo.toml"
                | "package.json"
                | "tsconfig.json"
                | "pyproject.toml"
                | "requirements.txt"
                | "go.mod"
                | "pom.xml"
                | "build.gradle"
                | "build.gradle.kts"
                | "cmakelists.txt"
                | "makefile"
                | "meson.build"
                | "pytest.ini"
                | "vitest.config.ts"
                | "jest.config.js"
        ) || file_name.ends_with(".csproj")
            || file_name.ends_with(".sln")
        {
            configs.insert(rel.clone());
        }

        let full = root.join(rel);
        match file_name.as_str() {
            "cargo.toml" => {
                pkg_mgrs.insert("cargo".into());
                build_cmds.insert(vec!["cargo".into(), "check".into(), "--workspace".into()]);
                test_cmds.insert(vec!["cargo".into(), "test".into(), "--workspace".into()]);
                if let Ok(text) = std::fs::read_to_string(&full) {
                    parse_cargo_toml(&text, &mut deps, &mut frameworks);
                }
            }
            "package.json" => {
                let pm = if path_set.contains("pnpm-lock.yaml") {
                    "pnpm"
                } else if path_set.contains("yarn.lock") {
                    "yarn"
                } else if path_set.contains("bun.lockb") {
                    "bun"
                } else {
                    "npm"
                };
                pkg_mgrs.insert(pm.into());
                if let Ok(text) = std::fs::read_to_string(&full) {
                    parse_package_json(
                        &text,
                        pm,
                        &mut deps,
                        &mut frameworks,
                        &mut build_cmds,
                        &mut test_cmds,
                    );
                }
            }
            "pyproject.toml" => {
                let pm = if path_set.contains("uv.lock") {
                    "uv"
                } else if path_set.contains("poetry.lock") {
                    "poetry"
                } else {
                    "pip"
                };
                pkg_mgrs.insert(pm.into());
                test_cmds.insert(vec!["pytest".into()]);
                if let Ok(text) = std::fs::read_to_string(&full) {
                    parse_python_hints(&text, &mut deps, &mut frameworks);
                }
            }
            "requirements.txt" => {
                pkg_mgrs.insert("pip".into());
                if let Ok(text) = std::fs::read_to_string(&full) {
                    for line in text.lines() {
                        let clean = line.split('#').next().unwrap_or("").trim();
                        if !clean.is_empty() && !clean.starts_with('-') {
                            let pkg = clean
                                .split(['=', '>', '<', '~', '['])
                                .next()
                                .unwrap_or("")
                                .trim();
                            if !pkg.is_empty() {
                                deps.insert(pkg.to_string());
                                detect_python_framework(pkg, &mut frameworks);
                            }
                        }
                    }
                }
            }
            "go.mod" => {
                pkg_mgrs.insert("go".into());
                build_cmds.insert(vec!["go".into(), "build".into(), "./...".into()]);
                test_cmds.insert(vec!["go".into(), "test".into(), "./...".into()]);
                if let Ok(text) = std::fs::read_to_string(&full) {
                    parse_go_mod(&text, &mut deps, &mut frameworks);
                }
            }
            "pom.xml" => {
                pkg_mgrs.insert("maven".into());
                build_cmds.insert(vec!["mvn".into(), "-q".into(), "compile".into()]);
                test_cmds.insert(vec!["mvn".into(), "-q".into(), "test".into()]);
                if let Ok(text) = std::fs::read_to_string(&full) {
                    if text.contains("spring-boot") {
                        frameworks.insert("Spring Boot".into());
                    }
                    if text.contains("junit") {
                        frameworks.insert("JUnit".into());
                    }
                }
            }
            "build.gradle" | "build.gradle.kts" => {
                pkg_mgrs.insert("gradle".into());
                test_cmds.insert(vec!["gradle".into(), "test".into()]);
            }
            "cmakelists.txt" => {
                pkg_mgrs.insert("cmake".into());
                build_cmds.insert(vec!["cmake".into(), "--build".into(), "build".into()]);
                test_cmds.insert(vec!["ctest".into(), "--test-dir".into(), "build".into()]);
            }
            "makefile" => {
                pkg_mgrs.insert("make".into());
                if let Ok(text) = std::fs::read_to_string(&full) {
                    if text.lines().any(|l| l.starts_with("test:")) {
                        test_cmds.insert(vec!["make".into(), "test".into()]);
                    }
                    if text.lines().any(|l| l.starts_with("build:")) {
                        build_cmds.insert(vec!["make".into(), "build".into()]);
                    }
                }
            }
            name if name.ends_with(".csproj") => {
                pkg_mgrs.insert("dotnet".into());
                build_cmds.insert(vec!["dotnet".into(), "build".into()]);
                test_cmds.insert(vec!["dotnet".into(), "test".into()]);
                if let Ok(text) = std::fs::read_to_string(&full) {
                    if text.contains("Microsoft.AspNetCore") {
                        frameworks.insert("ASP.NET Core".into());
                    }
                    if text.contains("xunit") || text.contains("NUnit") {
                        frameworks.insert(".NET Test".into());
                    }
                }
            }
            _ => {}
        }
    }

    DiscoveredBuildInfo {
        package_managers: pkg_mgrs.into_iter().collect(),
        frameworks: frameworks.into_iter().collect(),
        dependencies: deps.into_iter().collect(),
        build_commands: build_cmds.into_iter().collect(),
        test_commands: test_cmds.into_iter().collect(),
        config_files: configs.into_iter().collect(),
        instruction_files: instructions.into_iter().collect(),
    }
}

fn parse_cargo_toml(text: &str, deps: &mut BTreeSet<String>, frameworks: &mut BTreeSet<String>) {
    let mut in_deps = false;
    for raw in text.lines() {
        let line = raw.trim();
        if line.starts_with('[') {
            in_deps = line.contains("dependencies");
            continue;
        }
        if in_deps && !line.is_empty() && !line.starts_with('#') {
            if let Some((key, _)) = line.split_once('=') {
                let k = key.trim().trim_matches('"');
                if !k.is_empty() && !k.contains('.') {
                    deps.insert(k.to_string());
                    match k {
                        "tokio" => {
                            frameworks.insert("Tokio".into());
                        }
                        "axum" => {
                            frameworks.insert("Axum".into());
                        }
                        "actix-web" => {
                            frameworks.insert("Actix Web".into());
                        }
                        "clap" => {
                            frameworks.insert("Clap".into());
                        }
                        "sqlx" => {
                            frameworks.insert("SQLx".into());
                        }
                        "serde" => {
                            frameworks.insert("Serde".into());
                        }
                        _ => {}
                    }
                }
            }
        }
    }
}

fn parse_package_json(
    text: &str,
    pm: &str,
    deps: &mut BTreeSet<String>,
    frameworks: &mut BTreeSet<String>,
    build_cmds: &mut BTreeSet<Vec<String>>,
    test_cmds: &mut BTreeSet<Vec<String>>,
) {
    let Ok(val) = serde_json::from_str::<serde_json::Value>(text) else {
        return;
    };
    for section in ["dependencies", "devDependencies"] {
        if let Some(obj) = val.get(section).and_then(|v| v.as_object()) {
            for k in obj.keys() {
                deps.insert(k.clone());
                match k.as_str() {
                    "react" => {
                        frameworks.insert("React".into());
                    }
                    "next" => {
                        frameworks.insert("Next.js".into());
                    }
                    "vue" => {
                        frameworks.insert("Vue".into());
                    }
                    "svelte" => {
                        frameworks.insert("Svelte".into());
                    }
                    "express" => {
                        frameworks.insert("Express".into());
                    }
                    "@nestjs/core" => {
                        frameworks.insert("NestJS".into());
                    }
                    "vite" => {
                        frameworks.insert("Vite".into());
                    }
                    "vitest" => {
                        frameworks.insert("Vitest".into());
                    }
                    "jest" => {
                        frameworks.insert("Jest".into());
                    }
                    _ => {}
                }
            }
        }
    }
    if let Some(scripts) = val.get("scripts").and_then(|v| v.as_object()) {
        if scripts.contains_key("build") {
            build_cmds.insert(vec![pm.into(), "run".into(), "build".into()]);
        }
        if scripts.contains_key("test") {
            test_cmds.insert(vec![pm.into(), "test".into()]);
        }
    }
}

fn parse_python_hints(text: &str, deps: &mut BTreeSet<String>, frameworks: &mut BTreeSet<String>) {
    let lower = text.to_ascii_lowercase();
    for (needle, fw) in [
        ("fastapi", "FastAPI"),
        ("django", "Django"),
        ("flask", "Flask"),
        ("pytest", "Pytest"),
        ("pydantic", "Pydantic"),
        ("sqlalchemy", "SQLAlchemy"),
    ] {
        if lower.contains(needle) {
            deps.insert(needle.into());
            frameworks.insert(fw.into());
        }
    }
}

fn detect_python_framework(pkg: &str, frameworks: &mut BTreeSet<String>) {
    match pkg.to_ascii_lowercase().as_str() {
        "fastapi" => {
            frameworks.insert("FastAPI".into());
        }
        "django" => {
            frameworks.insert("Django".into());
        }
        "flask" => {
            frameworks.insert("Flask".into());
        }
        "pytest" => {
            frameworks.insert("Pytest".into());
        }
        _ => {}
    }
}

fn parse_go_mod(text: &str, deps: &mut BTreeSet<String>, frameworks: &mut BTreeSet<String>) {
    for raw in text.lines() {
        let line = raw.trim();
        let module = if let Some(rest) = line.strip_prefix("require ") {
            rest.split_whitespace().next().unwrap_or("")
        } else if !line.starts_with("module ")
            && !line.starts_with("go ")
            && !line.starts_with("require")
            && !line.starts_with(')')
            && !line.starts_with("//")
            && line.contains('/')
        {
            line.split_whitespace().next().unwrap_or("")
        } else {
            ""
        };
        if !module.is_empty() && !module.starts_with('(') {
            deps.insert(module.to_string());
            if module.contains("gin-gonic/gin") {
                frameworks.insert("Gin".into());
            } else if module.contains("labstack/echo") {
                frameworks.insert("Echo".into());
            } else if module.contains("gofiber/fiber") {
                frameworks.insert("Fiber".into());
            }
        }
    }
}

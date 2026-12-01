use crate::git_info::{inspect_git, GitInspection};
use crate::language::{
    detect_language, extract_imports, extract_symbols, is_source_language, Language,
};
use crate::manifest::{discover_manifests, DiscoveredBuildInfo};
use axis_core::{
    sha256_bytes, ContextId, ContextItem, ContextKind, EdgeRelation, GraphDimension, GraphEdge,
    Requirement, Result,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;
use std::time::UNIX_EPOCH;
use walkdir::WalkDir;

const SKIP_DIRS: &[&str] = &[
    ".git",
    ".axis",
    "target",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv",
    "dist",
    "build",
];

const MAX_INDEX_FILE_BYTES: u64 = 1_048_576;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileRecord {
    pub rel_path: String,
    pub language: Language,
    pub mtime_ns: i64,
    pub size_bytes: i64,
    pub sha256: String,
    pub symbols: Vec<String>,
    pub imports: Vec<String>,
    pub is_test: bool,
    pub imported_by: Vec<String>,
    pub callers: Vec<String>,
    pub tested_by: Vec<String>,
    pub co_changed: Vec<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct IncrementalStats {
    pub total_files: usize,
    pub cache_hits: usize,
    pub reindexed_files: usize,
    pub removed_files: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RepositoryProfile {
    pub root: String,
    pub languages: BTreeMap<String, usize>,
    pub directories: Vec<String>,
    pub entry_points: Vec<String>,
    pub build_info: DiscoveredBuildInfo,
    pub git: GitInspection,
    pub files: BTreeMap<String, FileRecord>,
    pub incremental_stats: IncrementalStats,
}

/// Inspect a repository completely without persisted incremental cache.
pub fn inspect_repository(root: &Path) -> Result<RepositoryProfile> {
    inspect_repository_with_cache(root, &BTreeMap::new()).map(|(profile, _)| profile)
}

/// Inspect a repository using an externally supplied file metadata cache.
/// Returns the full profile plus the set of newly discovered or modified relative paths.
pub fn inspect_repository_with_cache(
    root: &Path,
    cached: &BTreeMap<String, FileRecord>,
) -> Result<(RepositoryProfile, BTreeSet<String>)> {
    let mut dirs = BTreeSet::new();
    let mut rel_paths = Vec::new();
    let mut files: BTreeMap<String, FileRecord> = BTreeMap::new();
    let mut changed_or_new = BTreeSet::new();
    let mut stats = IncrementalStats::default();

    for entry in WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            let name = e.file_name().to_string_lossy();
            !SKIP_DIRS.contains(&name.as_ref())
        })
    {
        let Ok(entry) = entry else { continue };
        let path = entry.path();
        if entry.file_type().is_dir() {
            if let Ok(rel) = path.strip_prefix(root) {
                let s = rel.to_string_lossy().replace('\\', "/");
                if !s.is_empty() && dirs.len() < 200 {
                    dirs.insert(s);
                }
            }
            continue;
        }
        if !entry.file_type().is_file() {
            continue;
        }
        let Ok(rel_path) = path.strip_prefix(root) else {
            continue;
        };
        let rel = rel_path.to_string_lossy().replace('\\', "/");
        rel_paths.push(rel.clone());

        let Some(lang) = detect_language(path) else {
            continue;
        };
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        let size_bytes = meta.len() as i64;
        let mtime_ns = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_nanos() as i64)
            .unwrap_or(0);

        stats.total_files += 1;

        if let Some(prev) = cached.get(&rel) {
            if prev.mtime_ns == mtime_ns && prev.size_bytes == size_bytes && prev.language == lang {
                stats.cache_hits += 1;
                files.insert(rel, prev.clone());
                continue;
            }
        }

        stats.reindexed_files += 1;
        changed_or_new.insert(rel.clone());

        let (sha256, symbols, imports) = if meta.len() <= MAX_INDEX_FILE_BYTES {
            match std::fs::read(path) {
                Ok(bytes) => {
                    let digest = sha256_bytes(&bytes);
                    let text = String::from_utf8_lossy(&bytes);
                    let syms = extract_symbols(&lang, &text);
                    let imps = extract_imports(&lang, &text);
                    (digest, syms, imps)
                }
                Err(_) => (String::new(), Vec::new(), Vec::new()),
            }
        } else {
            (String::new(), Vec::new(), Vec::new())
        };

        files.insert(
            rel.clone(),
            FileRecord {
                rel_path: rel.clone(),
                language: lang,
                mtime_ns,
                size_bytes,
                sha256,
                symbols,
                imports,
                is_test: is_test_path(&rel),
                imported_by: Vec::new(),
                callers: Vec::new(),
                tested_by: Vec::new(),
                co_changed: Vec::new(),
            },
        );
    }

    stats.removed_files = cached.keys().filter(|k| !files.contains_key(*k)).count();

    let git = inspect_git(root);
    populate_cross_file_relations(&mut files, &git);

    let mut languages: BTreeMap<String, usize> = BTreeMap::new();
    let mut entry_points = Vec::new();
    for (rel, rec) in &files {
        if is_source_language(&rec.language) {
            *languages.entry(rec.language.label()).or_insert(0) += 1;
        }
        if is_entry_point(rel) {
            entry_points.push(rel.clone());
        }
    }

    let build_info = discover_manifests(root, &rel_paths);

    Ok((
        RepositoryProfile {
            root: normalize_root_key(root),
            languages,
            directories: dirs.into_iter().collect(),
            entry_points,
            build_info,
            git,
            files,
            incremental_stats: stats,
        },
        changed_or_new,
    ))
}

fn populate_cross_file_relations(files: &mut BTreeMap<String, FileRecord>, git: &GitInspection) {
    let mut stem_map: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for rel in files.keys() {
        if let Some(stem) = Path::new(rel).file_stem().and_then(|s| s.to_str()) {
            stem_map
                .entry(stem.to_ascii_lowercase())
                .or_default()
                .push(rel.clone());
        }
    }

    let snapshot: Vec<(String, Vec<String>, bool)> = files
        .values()
        .map(|f| (f.rel_path.clone(), f.imports.clone(), f.is_test))
        .collect();

    let mut imported_by: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
    let mut tested_by: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();

    for (importer, imports, importer_is_test) in &snapshot {
        for spec in imports {
            let tail = spec
                .replace("::", "/")
                .replace('\\', "/")
                .split('/')
                .next_back()
                .unwrap_or("")
                .split('.')
                .next()
                .unwrap_or("")
                .to_ascii_lowercase();
            if let Some(targets) = stem_map.get(&tail) {
                for target in targets {
                    if target != importer {
                        imported_by
                            .entry(target.clone())
                            .or_default()
                            .insert(importer.clone());
                        if *importer_is_test {
                            tested_by
                                .entry(target.clone())
                                .or_default()
                                .insert(importer.clone());
                        }
                    }
                }
            }
        }
    }

    // Also associate test files sharing the target file stem.
    for (rel, rec) in files.iter() {
        if !rec.is_test {
            continue;
        }
        let test_lower = rel.to_ascii_lowercase();
        for other in snapshot.iter().filter(|(_, _, is_t)| !*is_t) {
            if let Some(stem) = Path::new(&other.0).file_stem().and_then(|s| s.to_str()) {
                let stem_l = stem.to_ascii_lowercase();
                if stem_l.len() >= 3 && test_lower.contains(&stem_l) {
                    tested_by
                        .entry(other.0.clone())
                        .or_default()
                        .insert(rel.clone());
                }
            }
        }
    }

    for (rel, rec) in files.iter_mut() {
        rec.imported_by = imported_by
            .get(rel)
            .map(|s| s.iter().cloned().collect())
            .unwrap_or_default();
        rec.callers = rec.imported_by.clone();
        rec.tested_by = tested_by
            .get(rel)
            .map(|s| s.iter().cloned().collect())
            .unwrap_or_default();
        rec.co_changed = git.co_changed.get(rel).cloned().unwrap_or_default();
    }
}

/// Build Context Graph items and edges linking requirements to existing files, tests, configs, and instructions.
pub fn build_context_graph(
    profile: &RepositoryProfile,
    requirements: &[Requirement],
    max_files: usize,
) -> (Vec<ContextItem>, Vec<GraphEdge>) {
    let mut items = Vec::new();
    let mut edges = Vec::new();
    let mut path_to_ctx: BTreeMap<String, ContextId> = BTreeMap::new();
    let mut counter = 1usize;

    let mut ensure_ctx = |path: String,
                          kind: ContextKind,
                          lang: Option<String>,
                          summary: String,
                          sha: Option<String>,
                          req_id: Option<&axis_core::ReqId>| {
        let ctx_id = if let Some(existing) = path_to_ctx.get(&path) {
            existing.clone()
        } else {
            let id = ContextId::new(format!("CTX-{counter:03}"));
            counter += 1;
            path_to_ctx.insert(path.clone(), id.clone());
            items.push(ContextItem {
                id: id.clone(),
                kind,
                path: path.clone(),
                language: lang,
                summary,
                content_sha256: sha,
                linked_requirements: Vec::new(),
            });
            id
        };
        if let Some(rid) = req_id {
            if let Some(item) = items.iter_mut().find(|i| i.id == ctx_id) {
                if !item.linked_requirements.contains(rid) {
                    item.linked_requirements.push(rid.clone());
                }
            }
            edges.push(GraphEdge {
                from: rid.to_string(),
                to: ctx_id.to_string(),
                from_dimension: GraphDimension::Requirement,
                to_dimension: GraphDimension::Context,
                relation: EdgeRelation::RequiresContext,
                rationale: format!("Requirement {} matches repository artifact {}", rid, path),
            });
        }
        ctx_id
    };

    // Always surface repository instructions and key configs first.
    for instr in &profile.build_info.instruction_files {
        ensure_ctx(
            instr.clone(),
            ContextKind::Instruction,
            None,
            "Project instruction / rule file".into(),
            profile.files.get(instr).map(|f| f.sha256.clone()),
            None,
        );
    }

    for cfg in profile.build_info.config_files.iter().take(8) {
        ensure_ctx(
            cfg.clone(),
            ContextKind::Config,
            None,
            "Build / package configuration".into(),
            profile.files.get(cfg).map(|f| f.sha256.clone()),
            None,
        );
    }

    for req in requirements {
        let req_lower = req.text.to_ascii_lowercase();
        let req_tokens: BTreeSet<String> = req_lower
            .split(|c: char| !c.is_alphanumeric() && c != '_' && c != '.' && c != '/')
            .filter(|t| t.len() >= 3)
            .map(|t| t.to_string())
            .collect();

        let mut scored: Vec<(usize, &FileRecord)> = profile
            .files
            .values()
            .filter_map(|rec| {
                let mut score = 0usize;
                let path_l = rec.rel_path.to_ascii_lowercase();
                if req_lower.contains(&path_l) {
                    score += 100;
                }
                for tok in &req_tokens {
                    if path_l.contains(tok) {
                        score += 10;
                    }
                    if rec.symbols.iter().any(|s| s.to_ascii_lowercase() == *tok) {
                        score += 15;
                    }
                }
                if score > 0 {
                    Some((score, rec))
                } else {
                    None
                }
            })
            .collect();
        scored.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.rel_path.cmp(&b.1.rel_path)));

        for (_, rec) in scored.into_iter().take(max_files) {
            let kind = if rec.is_test {
                ContextKind::TestFile
            } else if profile.entry_points.contains(&rec.rel_path) {
                ContextKind::EntryPoint
            } else if !rec.symbols.is_empty() {
                ContextKind::ExistingImplementation
            } else {
                ContextKind::File
            };
            let summary = format!(
                "{} symbols, {} imports, {} callers",
                rec.symbols.len(),
                rec.imports.len(),
                rec.callers.len()
            );
            ensure_ctx(
                rec.rel_path.clone(),
                kind,
                Some(rec.language.label()),
                summary,
                Some(rec.sha256.clone()),
                Some(&req.id),
            );

            for test_path in rec.tested_by.iter().take(2) {
                ensure_ctx(
                    test_path.clone(),
                    ContextKind::TestFile,
                    profile.files.get(test_path).map(|f| f.language.label()),
                    format!("Test covering {}", rec.rel_path),
                    profile.files.get(test_path).map(|f| f.sha256.clone()),
                    Some(&req.id),
                );
            }
        }
    }

    (items, edges)
}

fn is_test_path(rel: &str) -> bool {
    let lower = rel.to_ascii_lowercase();
    let name = Path::new(&lower)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("");
    name.starts_with("test_")
        || name.ends_with("_test.rs")
        || name.ends_with("_test.py")
        || name.ends_with("_test.go")
        || name.contains(".test.")
        || name.contains(".spec.")
        || lower.starts_with("tests/")
        || lower.contains("/tests/")
        || lower.contains("/test/")
}

fn is_entry_point(rel: &str) -> bool {
    let lower = rel.to_ascii_lowercase();
    matches!(
        lower.as_str(),
        "src/main.rs"
            | "src/lib.rs"
            | "main.py"
            | "app.py"
            | "src/index.ts"
            | "src/index.js"
            | "index.ts"
            | "index.js"
            | "main.go"
            | "cmd/main.go"
            | "program.cs"
            | "src/main.c"
            | "src/main.cpp"
    ) || lower.ends_with("/main.java")
}

pub fn normalize_root_key(root: &Path) -> String {
    let s = root.to_string_lossy().replace('\\', "/");
    s.strip_prefix("//?/").unwrap_or(&s).to_string()
}

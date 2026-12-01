//! Multi-language repository inspection, incremental indexing, and Context Graph construction.

pub mod git_info;
pub mod inspector;
pub mod language;
pub mod manifest;

pub use git_info::{inspect_git, GitInspection};
pub use inspector::{
    build_context_graph, inspect_repository, inspect_repository_with_cache, normalize_root_key,
    FileRecord, IncrementalStats, RepositoryProfile,
};
pub use language::{detect_language, extract_imports, extract_symbols, Language};
pub use manifest::{discover_manifests, DiscoveredBuildInfo};

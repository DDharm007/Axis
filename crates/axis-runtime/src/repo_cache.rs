use crate::store::AxisStore;
use axis_core::{AxisError, Result};
use axis_repo::{
    inspect_repository_with_cache, normalize_root_key, FileRecord, Language, RepositoryProfile,
};
use chrono::Utc;
use sqlx::Row;
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

/// Incrementally inspect a repository, skipping re-parsing for unchanged files persisted in SQLite.
pub async fn inspect_repository_incremental(
    root: &Path,
    store: &AxisStore,
) -> Result<RepositoryProfile> {
    let root_str = normalize_root_key(root);
    let cached = load_cached_files(store, &root_str).await?;
    let (profile, changed_or_new) = inspect_repository_with_cache(root, &cached)?;
    sync_cached_files(store, &root_str, &profile.files, &changed_or_new, &cached).await?;
    Ok(profile)
}

async fn load_cached_files(
    store: &AxisStore,
    root_str: &str,
) -> Result<BTreeMap<String, FileRecord>> {
    let rows = sqlx::query(
        r#"SELECT rel_path, language, mtime_ns, size_bytes, sha256,
                  symbols_json, imports_json, is_test
           FROM repo_index_files WHERE repo_root = ?"#,
    )
    .bind(root_str)
    .fetch_all(store.pool())
    .await
    .map_err(|e| AxisError::Persistence(e.to_string()))?;

    let mut map = BTreeMap::new();
    for row in rows {
        let rel_path: String = row.get("rel_path");
        let language: Language = serde_json::from_str(row.get::<&str, _>("language"))?;
        let symbols: Vec<String> = serde_json::from_str(row.get::<&str, _>("symbols_json"))?;
        let imports: Vec<String> = serde_json::from_str(row.get::<&str, _>("imports_json"))?;
        map.insert(
            rel_path.clone(),
            FileRecord {
                rel_path,
                language,
                mtime_ns: row.get("mtime_ns"),
                size_bytes: row.get("size_bytes"),
                sha256: row.get("sha256"),
                symbols,
                imports,
                is_test: row.get::<i64, _>("is_test") != 0,
                imported_by: Vec::new(),
                callers: Vec::new(),
                tested_by: Vec::new(),
                co_changed: Vec::new(),
            },
        );
    }
    Ok(map)
}

async fn sync_cached_files(
    store: &AxisStore,
    root_str: &str,
    files: &BTreeMap<String, FileRecord>,
    changed_or_new: &BTreeSet<String>,
    previous: &BTreeMap<String, FileRecord>,
) -> Result<()> {
    let now = Utc::now().to_rfc3339();
    for rel in previous.keys() {
        if !files.contains_key(rel) {
            sqlx::query("DELETE FROM repo_index_files WHERE repo_root = ? AND rel_path = ?")
                .bind(root_str)
                .bind(rel)
                .execute(store.pool())
                .await
                .map_err(|e| AxisError::Persistence(e.to_string()))?;
        }
    }

    for rel in changed_or_new {
        if let Some(rec) = files.get(rel) {
            sqlx::query(
                r#"INSERT OR REPLACE INTO repo_index_files (
                    repo_root, rel_path, language, mtime_ns, size_bytes, sha256,
                    symbols_json, imports_json, is_test, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"#,
            )
            .bind(root_str)
            .bind(&rec.rel_path)
            .bind(serde_json::to_string(&rec.language)?)
            .bind(rec.mtime_ns)
            .bind(rec.size_bytes)
            .bind(&rec.sha256)
            .bind(serde_json::to_string(&rec.symbols)?)
            .bind(serde_json::to_string(&rec.imports)?)
            .bind(if rec.is_test { 1 } else { 0 })
            .bind(&now)
            .execute(store.pool())
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;
        }
    }
    Ok(())
}

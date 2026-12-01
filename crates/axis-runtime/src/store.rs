use axis_core::{
    sha256_canonical, AxisConfig, AxisError, CheckpointRecord, EvidenceFreshness, EvidenceRecord,
    ExecutionMode, FailureRecord, GraphMutationKind, LifecyclePhase, PlanningMode, PromptRecord,
    Result, RetryDelta, RunId, RunRecord, UnifiedGraph,
};
use chrono::{DateTime, Utc};
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous};
use sqlx::{Row, SqlitePool};
use std::path::Path;
use std::str::FromStr;

/// Transactional SQLite store for AXIS runs, prompts, graphs, checkpoints, evidence, and repository index.
#[derive(Debug, Clone)]
pub struct AxisStore {
    pool: SqlitePool,
}

impl AxisStore {
    /// Open or create the SQLite database under `config.db_path()` and run schema initialization.
    pub async fn open(config: &AxisConfig) -> Result<Self> {
        std::fs::create_dir_all(&config.state_dir)?;
        std::fs::create_dir_all(config.runs_dir())?;
        let db_path = config.db_path();
        Self::open_path(&db_path).await
    }

    /// Open a SQLite database at an explicit filesystem path (or `:memory:` for tests).
    pub async fn open_path(db_path: &Path) -> Result<Self> {
        if let Some(parent) = db_path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)?;
            }
        }
        let options = SqliteConnectOptions::new()
            .filename(db_path)
            .create_if_missing(true)
            .journal_mode(SqliteJournalMode::Wal)
            .synchronous(SqliteSynchronous::Normal)
            .foreign_keys(true);

        let pool = SqlitePoolOptions::new()
            .max_connections(4)
            .connect_with(options)
            .await
            .map_err(|e| AxisError::Persistence(format!("failed to connect sqlite: {e}")))?;

        let store = Self { pool };
        store.migrate().await?;
        Ok(store)
    }

    /// Open an isolated in-memory SQLite database for deterministic unit/integration tests.
    pub async fn open_in_memory() -> Result<Self> {
        let options = SqliteConnectOptions::from_str("sqlite::memory:")
            .map_err(|e| AxisError::Persistence(format!("invalid memory sqlite options: {e}")))?
            .foreign_keys(true);
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(options)
            .await
            .map_err(|e| AxisError::Persistence(format!("failed to open memory sqlite: {e}")))?;
        let store = Self { pool };
        store.migrate().await?;
        Ok(store)
    }

    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }

    async fn migrate(&self) -> Result<()> {
        let ddl = [
            r#"CREATE TABLE IF NOT EXISTS runs (
                id TEXT PRIMARY KEY,
                repo_root TEXT NOT NULL,
                phase TEXT NOT NULL,
                mode TEXT NOT NULL,
                planning_mode TEXT NOT NULL,
                planning_rationale TEXT NOT NULL,
                current_graph_version INTEGER NOT NULL,
                prompt_sha256 TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )"#,
            r#"CREATE TABLE IF NOT EXISTS prompts (
                run_id TEXT PRIMARY KEY REFERENCES runs(id) ON DELETE CASCADE,
                raw_text TEXT NOT NULL,
                sha256 TEXT NOT NULL,
                source_label TEXT NOT NULL,
                captured_at TEXT NOT NULL
            )"#,
            r#"CREATE TABLE IF NOT EXISTS graph_snapshots (
                run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
                version INTEGER NOT NULL,
                graph_json TEXT NOT NULL,
                graph_sha256 TEXT NOT NULL,
                mutation_kind TEXT,
                reason TEXT NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (run_id, version)
            )"#,
            r#"CREATE TABLE IF NOT EXISTS checkpoints (
                id TEXT PRIMARY KEY,
                run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
                phase TEXT NOT NULL,
                graph_version INTEGER NOT NULL,
                active_node_id TEXT,
                tree_snapshot_sha256 TEXT,
                summary TEXT NOT NULL,
                created_at TEXT NOT NULL
            )"#,
            r#"CREATE TABLE IF NOT EXISTS evidence_records (
                id TEXT PRIMARY KEY,
                run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
                graph_version INTEGER NOT NULL,
                node_id TEXT,
                verif_id TEXT NOT NULL,
                validator_id TEXT NOT NULL,
                verdict TEXT NOT NULL,
                freshness TEXT NOT NULL,
                record_json TEXT NOT NULL,
                prev_hash TEXT,
                record_hash TEXT NOT NULL,
                recorded_at TEXT NOT NULL
            )"#,
            r#"CREATE TABLE IF NOT EXISTS failure_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                fingerprint TEXT NOT NULL,
                run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
                node_id TEXT NOT NULL,
                attempt INTEGER NOT NULL,
                category TEXT NOT NULL,
                resolved INTEGER NOT NULL DEFAULT 0,
                record_json TEXT NOT NULL,
                recorded_at TEXT NOT NULL
            )"#,
            r#"CREATE TABLE IF NOT EXISTS repo_index_files (
                repo_root TEXT NOT NULL,
                rel_path TEXT NOT NULL,
                language TEXT NOT NULL,
                mtime_ns INTEGER NOT NULL,
                size_bytes INTEGER NOT NULL,
                sha256 TEXT NOT NULL,
                symbols_json TEXT NOT NULL,
                imports_json TEXT NOT NULL,
                is_test INTEGER NOT NULL,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (repo_root, rel_path)
            )"#,
            r#"CREATE TABLE IF NOT EXISTS observations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
                node_id TEXT,
                kind TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )"#,
            r#"CREATE TABLE IF NOT EXISTS agent_locks (
                run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
                path TEXT NOT NULL,
                agent_id TEXT NOT NULL,
                acquired_at TEXT NOT NULL,
                PRIMARY KEY (run_id, path)
            )"#,
        ];

        for stmt in ddl {
            sqlx::query(stmt)
                .execute(&self.pool)
                .await
                .map_err(|e| AxisError::Persistence(format!("migration failed: {e}")))?;
        }
        Ok(())
    }

    pub async fn create_run(&self, run: &RunRecord, prompt: &PromptRecord) -> Result<()> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;

        let phase_json = serde_json::to_string(&run.phase)?;
        let mode_json = serde_json::to_string(&run.mode)?;
        let plan_json = serde_json::to_string(&run.planning_mode)?;

        sqlx::query(
            r#"INSERT INTO runs (
                id, repo_root, phase, mode, planning_mode, planning_rationale,
                current_graph_version, prompt_sha256, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"#,
        )
        .bind(run.id.as_str())
        .bind(&run.repo_root)
        .bind(phase_json)
        .bind(mode_json)
        .bind(plan_json)
        .bind(&run.planning_rationale)
        .bind(run.current_graph_version as i64)
        .bind(&run.prompt_sha256)
        .bind(run.created_at.to_rfc3339())
        .bind(run.updated_at.to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        sqlx::query(
            r#"INSERT INTO prompts (run_id, raw_text, sha256, source_label, captured_at)
               VALUES (?, ?, ?, ?, ?)"#,
        )
        .bind(prompt.run_id.as_str())
        .bind(&prompt.raw_text)
        .bind(&prompt.sha256)
        .bind(&prompt.source_label)
        .bind(prompt.captured_at.to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        tx.commit()
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;
        Ok(())
    }

    pub async fn get_run(&self, run_id: &RunId) -> Result<RunRecord> {
        let row = sqlx::query(
            r#"SELECT id, repo_root, phase, mode, planning_mode, planning_rationale,
                      current_graph_version, prompt_sha256, created_at, updated_at
               FROM runs WHERE id = ?"#,
        )
        .bind(run_id.as_str())
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?
        .ok_or_else(|| AxisError::NotFound(format!("run {}", run_id)))?;

        parse_run_row(&row)
    }

    pub async fn get_latest_run(&self) -> Result<Option<RunRecord>> {
        let row = sqlx::query(
            r#"SELECT id, repo_root, phase, mode, planning_mode, planning_rationale,
                      current_graph_version, prompt_sha256, created_at, updated_at
               FROM runs ORDER BY updated_at DESC LIMIT 1"#,
        )
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        row.as_ref().map(parse_run_row).transpose()
    }

    pub async fn list_runs(&self) -> Result<Vec<RunRecord>> {
        let rows = sqlx::query(
            r#"SELECT id, repo_root, phase, mode, planning_mode, planning_rationale,
                      current_graph_version, prompt_sha256, created_at, updated_at
               FROM runs ORDER BY updated_at DESC"#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        rows.iter().map(parse_run_row).collect()
    }

    pub async fn get_prompt(&self, run_id: &RunId) -> Result<PromptRecord> {
        let row = sqlx::query(
            r#"SELECT run_id, raw_text, sha256, source_label, captured_at
               FROM prompts WHERE run_id = ?"#,
        )
        .bind(run_id.as_str())
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?
        .ok_or_else(|| AxisError::NotFound(format!("prompt for run {}", run_id)))?;

        let captured_str: String = row.get("captured_at");
        let captured_at = DateTime::parse_from_rfc3339(&captured_str)
            .map_err(|e| AxisError::Persistence(e.to_string()))?
            .with_timezone(&Utc);

        Ok(PromptRecord {
            run_id: RunId::new(row.get::<String, _>("run_id")),
            raw_text: row.get("raw_text"),
            sha256: row.get("sha256"),
            source_label: row.get("source_label"),
            captured_at,
        })
    }

    pub async fn update_run_phase(&self, run_id: &RunId, phase: LifecyclePhase) -> Result<()> {
        let phase_json = serde_json::to_string(&phase)?;
        let now = Utc::now().to_rfc3339();
        let res = sqlx::query("UPDATE runs SET phase = ?, updated_at = ? WHERE id = ?")
            .bind(phase_json)
            .bind(now)
            .bind(run_id.as_str())
            .execute(&self.pool)
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;
        if res.rows_affected() == 0 {
            return Err(AxisError::NotFound(format!("run {}", run_id)));
        }
        Ok(())
    }

    pub async fn update_run_planning(
        &self,
        run_id: &RunId,
        planning_mode: PlanningMode,
        rationale: &str,
    ) -> Result<()> {
        let plan_json = serde_json::to_string(&planning_mode)?;
        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE runs SET planning_mode = ?, planning_rationale = ?, updated_at = ? WHERE id = ?",
        )
        .bind(plan_json)
        .bind(rationale)
        .bind(now)
        .bind(run_id.as_str())
        .execute(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;
        Ok(())
    }

    pub async fn save_graph_snapshot(
        &self,
        graph: &UnifiedGraph,
        mutation_kind: Option<GraphMutationKind>,
        reason: &str,
    ) -> Result<String> {
        let graph_json = serde_json::to_string(graph)?;
        let graph_sha = sha256_canonical(graph)?;
        let mutation_json = mutation_kind
            .map(|m| serde_json::to_string(&m))
            .transpose()?;
        let now = Utc::now().to_rfc3339();

        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;

        sqlx::query(
            r#"INSERT OR REPLACE INTO graph_snapshots (
                run_id, version, graph_json, graph_sha256, mutation_kind, reason, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)"#,
        )
        .bind(graph.run_id.as_str())
        .bind(graph.version as i64)
        .bind(graph_json)
        .bind(&graph_sha)
        .bind(mutation_json)
        .bind(reason)
        .bind(&now)
        .execute(&mut *tx)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        sqlx::query("UPDATE runs SET current_graph_version = ?, updated_at = ? WHERE id = ?")
            .bind(graph.version as i64)
            .bind(&now)
            .bind(graph.run_id.as_str())
            .execute(&mut *tx)
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;

        tx.commit()
            .await
            .map_err(|e| AxisError::Persistence(e.to_string()))?;

        Ok(graph_sha)
    }

    pub async fn get_graph_snapshot(
        &self,
        run_id: &RunId,
        version: Option<u32>,
    ) -> Result<UnifiedGraph> {
        let row = match version {
            Some(v) => {
                sqlx::query(
                    "SELECT graph_json FROM graph_snapshots WHERE run_id = ? AND version = ?",
                )
                .bind(run_id.as_str())
                .bind(v as i64)
                .fetch_optional(&self.pool)
                .await
            }
            None => {
                sqlx::query(
                    "SELECT graph_json FROM graph_snapshots WHERE run_id = ? ORDER BY version DESC LIMIT 1",
                )
                .bind(run_id.as_str())
                .fetch_optional(&self.pool)
                .await
            }
        }
        .map_err(|e| AxisError::Persistence(e.to_string()))?
        .ok_or_else(|| AxisError::NotFound(format!("graph snapshot for run {}", run_id)))?;

        let raw: String = row.get("graph_json");
        let graph: UnifiedGraph = serde_json::from_str(&raw)?;
        Ok(graph)
    }

    pub async fn save_checkpoint(&self, chk: &CheckpointRecord) -> Result<()> {
        let phase_json = serde_json::to_string(&chk.phase)?;
        sqlx::query(
            r#"INSERT INTO checkpoints (
                id, run_id, phase, graph_version, active_node_id,
                tree_snapshot_sha256, summary, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"#,
        )
        .bind(chk.id.as_str())
        .bind(chk.run_id.as_str())
        .bind(phase_json)
        .bind(chk.graph_version as i64)
        .bind(chk.active_node_id.as_ref().map(|n| n.as_str()))
        .bind(&chk.tree_snapshot_sha256)
        .bind(&chk.summary)
        .bind(chk.created_at.to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;
        Ok(())
    }

    pub async fn list_checkpoints(&self, run_id: &RunId) -> Result<Vec<CheckpointRecord>> {
        let rows = sqlx::query(
            r#"SELECT id, run_id, phase, graph_version, active_node_id,
                      tree_snapshot_sha256, summary, created_at
               FROM checkpoints WHERE run_id = ? ORDER BY created_at ASC"#,
        )
        .bind(run_id.as_str())
        .fetch_all(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        let mut out = Vec::with_capacity(rows.len());
        for row in rows {
            let phase: LifecyclePhase = serde_json::from_str(row.get::<&str, _>("phase"))?;
            let created_at = DateTime::parse_from_rfc3339(row.get::<&str, _>("created_at"))
                .map_err(|e| AxisError::Persistence(e.to_string()))?
                .with_timezone(&Utc);
            out.push(CheckpointRecord {
                id: row.get::<String, _>("id").into(),
                run_id: row.get::<String, _>("run_id").into(),
                phase,
                graph_version: row.get::<i64, _>("graph_version") as u32,
                active_node_id: row
                    .get::<Option<String>, _>("active_node_id")
                    .map(Into::into),
                tree_snapshot_sha256: row.get("tree_snapshot_sha256"),
                summary: row.get("summary"),
                created_at,
            });
        }
        Ok(out)
    }

    pub async fn append_evidence(&self, record: &EvidenceRecord) -> Result<()> {
        let verdict_json = serde_json::to_string(&record.verdict)?;
        let freshness_json = serde_json::to_string(&record.freshness)?;
        let record_json = serde_json::to_string(record)?;
        sqlx::query(
            r#"INSERT INTO evidence_records (
                id, run_id, graph_version, node_id, verif_id, validator_id,
                verdict, freshness, record_json, prev_hash, record_hash, recorded_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"#,
        )
        .bind(record.id.as_str())
        .bind(record.run_id.as_str())
        .bind(record.graph_version as i64)
        .bind(record.node_id.as_ref().map(|n| n.as_str()))
        .bind(record.verif_id.as_str())
        .bind(&record.validator_id)
        .bind(verdict_json)
        .bind(freshness_json)
        .bind(record_json)
        .bind(&record.prev_hash)
        .bind(&record.record_hash)
        .bind(record.recorded_at.to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;
        Ok(())
    }

    pub async fn list_evidence(&self, run_id: &RunId) -> Result<Vec<EvidenceRecord>> {
        let rows = sqlx::query(
            "SELECT record_json FROM evidence_records WHERE run_id = ? ORDER BY recorded_at ASC, rowid ASC",
        )
        .bind(run_id.as_str())
        .fetch_all(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        rows.into_iter()
            .map(|r| {
                serde_json::from_str::<EvidenceRecord>(r.get::<&str, _>("record_json"))
                    .map_err(Into::into)
            })
            .collect()
    }

    pub async fn mark_evidence_stale(&self, run_id: &RunId) -> Result<u64> {
        let records = self.list_evidence(run_id).await?;
        let mut updated = 0u64;
        for mut rec in records {
            if rec.freshness == EvidenceFreshness::Fresh {
                rec.freshness = EvidenceFreshness::Stale;
                let fresh_json = serde_json::to_string(&rec.freshness)?;
                let rec_json = serde_json::to_string(&rec)?;
                sqlx::query(
                    "UPDATE evidence_records SET freshness = ?, record_json = ? WHERE id = ?",
                )
                .bind(fresh_json)
                .bind(rec_json)
                .bind(rec.id.as_str())
                .execute(&self.pool)
                .await
                .map_err(|e| AxisError::Persistence(e.to_string()))?;
                updated += 1;
            }
        }
        Ok(updated)
    }

    pub async fn record_failure(&self, failure: &FailureRecord) -> Result<()> {
        let cat_json = serde_json::to_string(&failure.category)?;
        let rec_json = serde_json::to_string(failure)?;
        sqlx::query(
            r#"INSERT INTO failure_records (
                fingerprint, run_id, node_id, attempt, category, resolved, record_json, recorded_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"#,
        )
        .bind(&failure.fingerprint)
        .bind(failure.run_id.as_str())
        .bind(failure.node_id.as_str())
        .bind(failure.attempt as i64)
        .bind(cat_json)
        .bind(if failure.resolved { 1 } else { 0 })
        .bind(rec_json)
        .bind(failure.recorded_at.to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;
        Ok(())
    }

    pub async fn list_failures(&self, run_id: &RunId) -> Result<Vec<FailureRecord>> {
        let rows =
            sqlx::query("SELECT record_json FROM failure_records WHERE run_id = ? ORDER BY id ASC")
                .bind(run_id.as_str())
                .fetch_all(&self.pool)
                .await
                .map_err(|e| AxisError::Persistence(e.to_string()))?;

        rows.into_iter()
            .map(|r| {
                serde_json::from_str::<FailureRecord>(r.get::<&str, _>("record_json"))
                    .map_err(Into::into)
            })
            .collect()
    }

    pub async fn resolve_failure_fingerprint(
        &self,
        run_id: &RunId,
        fingerprint: &str,
        delta: &RetryDelta,
    ) -> Result<()> {
        if !delta.has_meaningful_change() {
            return Err(AxisError::DuplicateRetryBlocked {
                fingerprint: fingerprint.to_string(),
                reason: "retry delta must record a meaningful change in diagnosis, context, strategy, parameters, dependencies, or conditions".into(),
            });
        }
        let rows = sqlx::query(
            "SELECT id, record_json FROM failure_records WHERE run_id = ? AND fingerprint = ? AND resolved = 0",
        )
        .bind(run_id.as_str())
        .bind(fingerprint)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        if rows.is_empty() {
            return Err(AxisError::NotFound(format!(
                "unresolved failure fingerprint {} for run {}",
                fingerprint, run_id
            )));
        }

        for row in rows {
            let row_id: i64 = row.get("id");
            let mut rec: FailureRecord = serde_json::from_str(row.get::<&str, _>("record_json"))?;
            rec.resolved = true;
            rec.retry_delta = Some(delta.clone());
            let updated_json = serde_json::to_string(&rec)?;
            sqlx::query("UPDATE failure_records SET resolved = 1, record_json = ? WHERE id = ?")
                .bind(updated_json)
                .bind(row_id)
                .execute(&self.pool)
                .await
                .map_err(|e| AxisError::Persistence(e.to_string()))?;
        }
        Ok(())
    }

    pub async fn record_observation(
        &self,
        run_id: &RunId,
        node_id: Option<&str>,
        kind: &str,
        payload: &serde_json::Value,
    ) -> Result<()> {
        sqlx::query(
            "INSERT INTO observations (run_id, node_id, kind, payload_json, created_at) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(run_id.as_str())
        .bind(node_id)
        .bind(kind)
        .bind(serde_json::to_string(payload)?)
        .bind(Utc::now().to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| AxisError::Persistence(e.to_string()))?;
        Ok(())
    }

    /// List recorded runtime observations for `run_id`, optionally filtered by `kind`.
    pub async fn list_observations(
        &self,
        run_id: &RunId,
        kind: Option<&str>,
    ) -> Result<Vec<(Option<String>, String, serde_json::Value)>> {
        let rows = match kind {
            Some(k) => {
                sqlx::query(
                    "SELECT node_id, kind, payload_json FROM observations WHERE run_id = ? AND kind = ? ORDER BY id ASC",
                )
                .bind(run_id.as_str())
                .bind(k)
                .fetch_all(&self.pool)
                .await
            }
            None => {
                sqlx::query(
                    "SELECT node_id, kind, payload_json FROM observations WHERE run_id = ? ORDER BY id ASC",
                )
                .bind(run_id.as_str())
                .fetch_all(&self.pool)
                .await
            }
        }
        .map_err(|e| AxisError::Persistence(e.to_string()))?;

        let mut out = Vec::with_capacity(rows.len());
        for row in rows {
            let node_id: Option<String> = row.get("node_id");
            let obs_kind: String = row.get("kind");
            let raw_json: String = row.get("payload_json");
            let val: serde_json::Value = serde_json::from_str(&raw_json)?;
            out.push((node_id, obs_kind, val));
        }
        Ok(out)
    }
}

fn parse_run_row(row: &sqlx::sqlite::SqliteRow) -> Result<RunRecord> {
    let phase: LifecyclePhase = serde_json::from_str(row.get::<&str, _>("phase"))?;
    let mode: ExecutionMode = serde_json::from_str(row.get::<&str, _>("mode"))?;
    let planning_mode: PlanningMode = serde_json::from_str(row.get::<&str, _>("planning_mode"))?;
    let created_at = DateTime::parse_from_rfc3339(row.get::<&str, _>("created_at"))
        .map_err(|e| AxisError::Persistence(e.to_string()))?
        .with_timezone(&Utc);
    let updated_at = DateTime::parse_from_rfc3339(row.get::<&str, _>("updated_at"))
        .map_err(|e| AxisError::Persistence(e.to_string()))?
        .with_timezone(&Utc);

    Ok(RunRecord {
        id: RunId::new(row.get::<String, _>("id")),
        repo_root: row.get("repo_root"),
        phase,
        mode,
        planning_mode,
        planning_rationale: row.get("planning_rationale"),
        current_graph_version: row.get::<i64, _>("current_graph_version") as u32,
        prompt_sha256: row.get("prompt_sha256"),
        created_at,
        updated_at,
    })
}

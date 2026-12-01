use axis_core::{
    sha256_canonical, sha256_str, AxisConfig, AxisError, EvidenceRecord, Result, RunId,
};
use axis_runtime::AxisStore;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::io::Write;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnchorRecord {
    pub run_key: String,
    pub sequence: usize,
    pub ledger_head: String,
    pub previous_anchor_hash: Option<String>,
    pub timestamp: String,
    pub anchor_hash: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChainVerification {
    pub valid: bool,
    pub record_count: usize,
    pub ledger_head: Option<String>,
    pub anchor_matched: bool,
    pub reason: String,
}

pub fn ledger_jsonl_path(config: &AxisConfig, run_id: &RunId) -> PathBuf {
    config.run_dir(run_id.as_str()).join("evidence.jsonl")
}

pub fn anchor_file_path(config: &AxisConfig, run_id: &RunId) -> Option<PathBuf> {
    let dir = config.anchor_dir.as_ref()?;
    let key = sha256_str(&format!(
        "{}::{}",
        config.workspace_root.to_string_lossy().replace('\\', "/"),
        run_id
    ));
    Some(dir.join(format!("{key}.jsonl")))
}

/// Append a hash-linked `EvidenceRecord` to SQLite, JSONL ledger, and external user-local anchor.
pub async fn append_anchored_evidence(
    config: &AxisConfig,
    store: &AxisStore,
    mut record: EvidenceRecord,
) -> Result<EvidenceRecord> {
    let existing = store.list_evidence(&record.run_id).await?;
    let prev_hash = existing.last().map(|e| e.record_hash.clone());
    record.prev_hash = prev_hash;
    record.record_hash = String::new();
    record.record_hash = sha256_canonical(&record)?;

    store.append_evidence(&record).await?;

    let jsonl_path = ledger_jsonl_path(config, &record.run_id);
    if let Some(parent) = jsonl_path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let mut file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&jsonl_path)?;
    writeln!(file, "{}", serde_json::to_string(&record)?)?;

    if let Some(anchor_path) = anchor_file_path(config, &record.run_id) {
        append_anchor_head(&anchor_path, &record.run_id, &record.record_hash)?;
    }

    Ok(record)
}

fn append_anchor_head(path: &Path, run_id: &RunId, ledger_head: &str) -> Result<()> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let run_key = sha256_str(run_id.as_str());
    let mut existing = Vec::new();
    if path.exists() {
        let raw = std::fs::read_to_string(path)?;
        for line in raw.lines() {
            if !line.trim().is_empty() {
                if let Ok(rec) = serde_json::from_str::<AnchorRecord>(line) {
                    existing.push(rec);
                }
            }
        }
    }
    let previous_anchor_hash = existing.last().map(|r| r.anchor_hash.clone());
    let mut anchor = AnchorRecord {
        run_key,
        sequence: existing.len() + 1,
        ledger_head: ledger_head.to_string(),
        previous_anchor_hash,
        timestamp: Utc::now().to_rfc3339(),
        anchor_hash: String::new(),
    };
    anchor.anchor_hash = sha256_canonical(&anchor)?;

    let mut f = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)?;
    writeln!(f, "{}", serde_json::to_string(&anchor)?)?;
    Ok(())
}

/// Verify hash-chain linkage across SQLite + JSONL ledger and match against user-local anchor head.
pub async fn verify_evidence_chain(
    config: &AxisConfig,
    store: &AxisStore,
    run_id: &RunId,
) -> Result<ChainVerification> {
    let records = store.list_evidence(run_id).await?;
    if records.is_empty() {
        return Ok(ChainVerification {
            valid: true,
            record_count: 0,
            ledger_head: None,
            anchor_matched: true,
            reason: "empty evidence ledger".into(),
        });
    }

    let mut expected_prev: Option<String> = None;
    for rec in &records {
        if rec.prev_hash != expected_prev {
            return Ok(ChainVerification {
                valid: false,
                record_count: records.len(),
                ledger_head: records.last().map(|r| r.record_hash.clone()),
                anchor_matched: false,
                reason: format!("broken prev_hash link at evidence {}", rec.id),
            });
        }
        let mut copy = rec.clone();
        copy.record_hash = String::new();
        // Freshness can transition from Fresh -> Stale in SQLite while keeping original record hash
        // bound to original Fresh issuance; verify against Fresh if current state is Stale.
        let computed = sha256_canonical(&copy)?;
        let fresh_variant_match = if computed != rec.record_hash
            && copy.freshness == axis_core::EvidenceFreshness::Stale
        {
            copy.freshness = axis_core::EvidenceFreshness::Fresh;
            sha256_canonical(&copy)? == rec.record_hash
        } else {
            computed == rec.record_hash
        };
        if !fresh_variant_match {
            return Ok(ChainVerification {
                valid: false,
                record_count: records.len(),
                ledger_head: records.last().map(|r| r.record_hash.clone()),
                anchor_matched: false,
                reason: format!("tampered record hash at evidence {}", rec.id),
            });
        }
        expected_prev = Some(rec.record_hash.clone());
    }

    let ledger_head = expected_prev.clone();
    // Verify JSONL ledger on disk matches SQLite head if file exists.
    let jsonl_path = ledger_jsonl_path(config, run_id);
    if jsonl_path.exists() {
        let raw = std::fs::read_to_string(&jsonl_path)?;
        let disk_lines: Vec<EvidenceRecord> = raw
            .lines()
            .filter(|l| !l.trim().is_empty())
            .map(serde_json::from_str)
            .collect::<std::result::Result<Vec<_>, _>>()?;
        if disk_lines.len() != records.len()
            || disk_lines.last().map(|r| &r.record_hash) != ledger_head.as_ref()
        {
            return Ok(ChainVerification {
                valid: false,
                record_count: records.len(),
                ledger_head,
                anchor_matched: false,
                reason: "evidence.jsonl on disk diverges from SQLite ledger".into(),
            });
        }
    }

    // Verify against external user-local anchor store if configured.
    let anchor_matched = if let Some(anchor_path) = anchor_file_path(config, run_id) {
        if anchor_path.exists() {
            let raw = std::fs::read_to_string(&anchor_path)?;
            let anchors: Vec<AnchorRecord> = raw
                .lines()
                .filter(|l| !l.trim().is_empty())
                .map(serde_json::from_str)
                .collect::<std::result::Result<Vec<_>, _>>()
                .map_err(|e| AxisError::Persistence(format!("corrupt anchor file: {e}")))?;
            anchors.last().map(|a| &a.ledger_head) == ledger_head.as_ref()
        } else {
            false
        }
    } else {
        true
    };

    if !anchor_matched {
        return Ok(ChainVerification {
            valid: false,
            record_count: records.len(),
            ledger_head,
            anchor_matched: false,
            reason: "external user-local anchor head mismatch or missing (possible ledger rewrite)"
                .into(),
        });
    }

    Ok(ChainVerification {
        valid: true,
        record_count: records.len(),
        ledger_head,
        anchor_matched: true,
        reason: "hash chain and external anchor verified".into(),
    })
}

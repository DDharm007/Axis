use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

/// Execution budget profile controlling planning/verification intensity.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BudgetProfile {
    Eco,
    #[default]
    Balanced,
    Deep,
    Team,
}

/// Runtime configuration for an AXIS workspace.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AxisConfig {
    pub workspace_root: PathBuf,
    pub state_dir: PathBuf,
    pub anchor_dir: Option<PathBuf>,
    pub default_budget: BudgetProfile,
    pub validator_timeout_secs: u64,
    pub max_output_capture_bytes: usize,
    pub max_retries_per_node: u32,
    pub max_graph_evolutions: u32,
}

impl AxisConfig {
    /// Build a default configuration rooted at `workspace_root`.
    pub fn for_workspace(workspace_root: impl AsRef<Path>) -> Self {
        let root = workspace_root.as_ref().to_path_buf();
        let state_dir = root.join(".axis");
        let anchor_dir = default_anchor_dir();
        Self {
            workspace_root: root,
            state_dir,
            anchor_dir,
            default_budget: BudgetProfile::Balanced,
            validator_timeout_secs: 300,
            max_output_capture_bytes: 1_048_576,
            max_retries_per_node: 3,
            max_graph_evolutions: 24,
        }
    }

    pub fn db_path(&self) -> PathBuf {
        self.state_dir.join("axis.db")
    }

    pub fn config_path(&self) -> PathBuf {
        self.state_dir.join("config.json")
    }

    pub fn runs_dir(&self) -> PathBuf {
        self.state_dir.join("runs")
    }

    pub fn run_dir(&self, run_id: &str) -> PathBuf {
        self.runs_dir().join(run_id)
    }

    /// Load `.axis/config.json` if present, otherwise return defaults for `workspace_root`.
    pub fn load_or_default(workspace_root: impl AsRef<Path>) -> crate::Result<Self> {
        let root = workspace_root.as_ref();
        let default = Self::for_workspace(root);
        let path = default.config_path();
        if !path.exists() {
            return Ok(default);
        }
        let raw = std::fs::read_to_string(&path)?;
        let mut parsed: AxisConfig = serde_json::from_str(&raw).map_err(|err| {
            crate::AxisError::Config(format!(
                "invalid configuration at {}: {err}",
                path.display()
            ))
        })?;
        if parsed.workspace_root.as_os_str().is_empty() {
            parsed.workspace_root = root.to_path_buf();
        }
        if parsed.state_dir.as_os_str().is_empty() {
            parsed.state_dir = root.join(".axis");
        }
        Ok(parsed)
    }
}

fn default_anchor_dir() -> Option<PathBuf> {
    std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .map(|home| PathBuf::from(home).join(".axis").join("anchors"))
}

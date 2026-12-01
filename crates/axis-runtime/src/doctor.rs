use axis_core::AxisConfig;
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolProbe {
    pub name: String,
    pub available: bool,
    pub version_line: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DoctorReport {
    pub version: String,
    pub workspace_root: String,
    pub axis_initialized: bool,
    pub sqlite_db_exists: bool,
    pub anchor_dir_configured: bool,
    pub tools: Vec<ToolProbe>,
    pub host_capabilities: Vec<HostCapabilitySummary>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HostCapabilitySummary {
    pub host: String,
    pub cli_detected: bool,
    pub enforcement_mode: String,
}

pub fn run_doctor(workspace_root: &Path) -> DoctorReport {
    let config = AxisConfig::for_workspace(workspace_root);
    let tools = [
        ("rustc", &["--version"][..]),
        ("cargo", &["--version"][..]),
        ("git", &["--version"][..]),
        ("python", &["--version"][..]),
        ("node", &["--version"][..]),
        ("agy", &["--version"][..]),
        ("codex", &["--version"][..]),
        ("claude", &["--version"][..]),
        ("cursor", &["--version"][..]),
    ]
    .into_iter()
    .map(|(bin, args)| probe_binary(bin, args))
    .collect::<Vec<_>>();

    let find_avail = |name: &str| tools.iter().any(|t| t.name == name && t.available);
    let host_capabilities = vec![
        HostCapabilitySummary {
            host: "antigravity".into(),
            cli_detected: find_avail("agy"),
            enforcement_mode: "native-plugin-hooks (or advisory skill when plugin not installed)"
                .into(),
        },
        HostCapabilitySummary {
            host: "codex".into(),
            cli_detected: find_avail("codex"),
            enforcement_mode: "advisory-skill-and-agents-md".into(),
        },
        HostCapabilitySummary {
            host: "claude-code".into(),
            cli_detected: find_avail("claude"),
            enforcement_mode: "hook-template-plus-skill".into(),
        },
        HostCapabilitySummary {
            host: "cursor".into(),
            cli_detected: find_avail("cursor"),
            enforcement_mode: "rules-and-skill-advisory".into(),
        },
    ];

    DoctorReport {
        version: env!("CARGO_PKG_VERSION").to_string(),
        workspace_root: workspace_root.to_string_lossy().to_string(),
        axis_initialized: config.state_dir.is_dir(),
        sqlite_db_exists: config.db_path().is_file(),
        anchor_dir_configured: config.anchor_dir.is_some(),
        tools,
        host_capabilities,
    }
}

fn probe_binary(name: &str, args: &[&str]) -> ToolProbe {
    let output = Command::new(name).args(args).output();
    match output {
        Ok(out) if out.status.success() => {
            let stdout = String::from_utf8_lossy(&out.stdout);
            let line = stdout.lines().next().map(|s| s.trim().to_string());
            ToolProbe {
                name: name.to_string(),
                available: true,
                version_line: line,
            }
        }
        _ => ToolProbe {
            name: name.to_string(),
            available: false,
            version_line: None,
        },
    }
}

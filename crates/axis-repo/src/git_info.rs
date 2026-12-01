use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;
use std::process::Command;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct GitInspection {
    pub is_git_repo: bool,
    pub branch: Option<String>,
    pub head_commit: Option<String>,
    pub dirty_files: Vec<String>,
    pub co_changed: BTreeMap<String, Vec<String>>,
}

pub fn inspect_git(root: &Path) -> GitInspection {
    let top = Command::new("git")
        .args(["rev-parse", "--show-toplevel"])
        .current_dir(root)
        .output();
    let Ok(top_out) = top else {
        return GitInspection::default();
    };
    if !top_out.status.success() {
        return GitInspection::default();
    }

    let branch = run_git_trimmed(root, &["rev-parse", "--abbrev-ref", "HEAD"]);
    let head_commit = run_git_trimmed(root, &["rev-parse", "--verify", "HEAD"]);
    let dirty_files = git_status_files(root);
    let co_changed = git_co_change_map(root, 50);

    GitInspection {
        is_git_repo: true,
        branch,
        head_commit,
        dirty_files,
        co_changed,
    }
}

fn run_git_trimmed(root: &Path, args: &[&str]) -> Option<String> {
    let out = Command::new("git")
        .args(args)
        .current_dir(root)
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if text.is_empty() {
        None
    } else {
        Some(text)
    }
}

fn git_status_files(root: &Path) -> Vec<String> {
    let Ok(out) = Command::new("git")
        .args(["status", "--porcelain"])
        .current_dir(root)
        .output()
    else {
        return Vec::new();
    };
    if !out.status.success() {
        return Vec::new();
    }
    String::from_utf8_lossy(&out.stdout)
        .lines()
        .filter_map(|line| {
            if line.len() > 3 {
                Some(line[3..].trim().replace('\\', "/"))
            } else {
                None
            }
        })
        .collect()
}

fn git_co_change_map(root: &Path, commits: usize) -> BTreeMap<String, Vec<String>> {
    let limit_arg = format!("-n{commits}");
    let Ok(out) = Command::new("git")
        .args([
            "log",
            &limit_arg,
            "--name-only",
            "--pretty=format:COMMIT:%H",
        ])
        .current_dir(root)
        .output()
    else {
        return BTreeMap::new();
    };
    if !out.status.success() {
        return BTreeMap::new();
    }

    let mut counts: BTreeMap<String, BTreeMap<String, usize>> = BTreeMap::new();
    let mut current: BTreeSet<String> = BTreeSet::new();

    let flush = |files: &BTreeSet<String>,
                 counts: &mut BTreeMap<String, BTreeMap<String, usize>>| {
        if files.len() > 1 && files.len() <= 40 {
            for a in files {
                let bucket = counts.entry(a.clone()).or_default();
                for b in files {
                    if a != b {
                        *bucket.entry(b.clone()).or_insert(0) += 1;
                    }
                }
            }
        }
    };

    for raw in String::from_utf8_lossy(&out.stdout).lines() {
        let line = raw.trim();
        if line.starts_with("COMMIT:") {
            flush(&current, &mut counts);
            current.clear();
        } else if !line.is_empty() {
            current.insert(line.replace('\\', "/"));
        }
    }
    flush(&current, &mut counts);

    counts
        .into_iter()
        .map(|(file, peers)| {
            let mut ranked: Vec<(String, usize)> = peers.into_iter().collect();
            ranked.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
            (file, ranked.into_iter().take(8).map(|(p, _)| p).collect())
        })
        .collect()
}

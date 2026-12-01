use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MutationLevel {
    None,
    Write,
    Mutation,
    Destructive,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ShellClassification {
    pub mutation: MutationLevel,
    pub reasons: Vec<String>,
    pub executable: String,
    pub argv: Vec<String>,
    pub paths: Vec<String>,
    pub network: bool,
}

const DANGEROUS_ENV_VARS: &[&str] = &[
    "LD_PRELOAD",
    "LD_LIBRARY_PATH",
    "LD_AUDIT",
    "DYLD_INSERT_LIBRARIES",
    "DYLD_LIBRARY_PATH",
    "PAGER",
    "EDITOR",
    "VISUAL",
    "GIT_PAGER",
    "GIT_EDITOR",
    "GIT_SEQUENCE_EDITOR",
    "GIT_EXTERNAL_DIFF",
    "GIT_SSH",
    "GIT_SSH_COMMAND",
    "GIT_ASKPASS",
    "PYTHONPATH",
    "PYTHONSTARTUP",
    "PYTHONHOME",
    "NODE_OPTIONS",
    "RUBYOPT",
    "PERL5OPT",
    "PERL5LIB",
    "BASH_ENV",
    "ENV",
    "PROMPT_COMMAND",
];

const WRAPPERS: &[&str] = &["env", "sudo", "command", "nohup", "time", "nice", "stdbuf"];

const DESTRUCTIVE_BINARIES: &[&str] = &[
    "rm",
    "mv",
    "dd",
    "truncate",
    "tee",
    "chmod",
    "chown",
    "docker",
    "kubectl",
    "terraform",
    "aws",
    "gcloud",
    "az",
    "curl",
    "wget",
    "ssh",
    "scp",
    "rsync",
    "del",
    "rmdir",
    "format",
    "diskpart",
];

const READ_BINARIES: &[&str] = &[
    "ls", "dir", "cat", "type", "head", "tail", "grep", "rg", "find", "echo", "pwd", "which",
    "where", "wc", "diff", "jq", "whoami", "date", "uname", "true", "false",
];

const WRITE_BINARIES: &[&str] = &[
    "cp", "copy", "touch", "mkdir", "ln", "patch", "tar", "unzip", "zip", "install", "ed", "ex",
    "vi", "vim", "nano", "emacs",
];

/// Split a shell command line into segments across unquoted `;`, `&`, `&&`, `|`, `||`, `\n`, `\r\n`,
/// preserving quoted strings like `echo "a;b"` or `rg "foo|bar"` cleanly.
pub fn split_shell_segments_quote_aware(
    command: &str,
) -> std::result::Result<Vec<SegmentInfo>, String> {
    let bytes = command.as_bytes();
    let mut segments = Vec::new();
    let mut cur = String::new();
    let mut has_pipe = false;
    let mut has_substitution = false;
    let mut redirects = Vec::new();

    let mut in_single = false;
    let mut in_double = false;
    let mut in_backtick = false;
    let mut escape = false;
    let mut paren_depth = 0usize;
    let mut i = 0usize;

    while i < bytes.len() {
        let ch = bytes[i] as char;

        if escape {
            cur.push(ch);
            escape = false;
            i += 1;
            continue;
        }

        if ch == '\\' && !in_single {
            cur.push(ch);
            escape = true;
            i += 1;
            continue;
        }

        if ch == '\'' && !in_double && !in_backtick {
            in_single = !in_single;
            cur.push(ch);
            i += 1;
            continue;
        }

        if ch == '"' && !in_single && !in_backtick {
            in_double = !in_double;
            cur.push(ch);
            i += 1;
            continue;
        }

        if ch == '`' && !in_single {
            in_backtick = !in_backtick;
            has_substitution = true;
            cur.push(ch);
            i += 1;
            continue;
        }

        if !in_single {
            // Detect $(...), <(...), >(...)
            if (ch == '$' || ch == '<' || ch == '>') && i + 1 < bytes.len() && bytes[i + 1] == b'('
            {
                has_substitution = true;
                paren_depth += 1;
                cur.push(ch);
                cur.push('(');
                i += 2;
                continue;
            }
            if paren_depth > 0 {
                if ch == '(' {
                    paren_depth += 1;
                } else if ch == ')' {
                    paren_depth -= 1;
                }
                cur.push(ch);
                i += 1;
                continue;
            }
        }

        if !in_single && !in_double && !in_backtick && paren_depth == 0 {
            // Detect unquoted pipeline, separator, or redirection.
            if ch == '|' || ch == '&' || ch == ';' || ch == '\n' || ch == '\r' {
                if ch == '|' && !(i + 1 < bytes.len() && bytes[i + 1] == b'|') {
                    has_pipe = true;
                }
                if !cur.trim().is_empty() {
                    segments.push(SegmentInfo {
                        text: cur.trim().to_string(),
                        has_pipe_after: ch == '|',
                        has_substitution,
                        redirects: std::mem::take(&mut redirects),
                    });
                    has_substitution = false;
                }
                cur.clear();
                if ((ch == '|' || ch == '&') && i + 1 < bytes.len() && bytes[i + 1] as char == ch)
                    || (ch == '\r' && i + 1 < bytes.len() && bytes[i + 1] == b'\n')
                {
                    i += 2;
                } else {
                    i += 1;
                }
                continue;
            }

            if ch == '>' || ch == '<' {
                // Skip fd number prefix like `2>` if already appended, record redirect target.
                let is_out = ch == '>';
                let mut step = 1usize;
                if is_out && i + 1 < bytes.len() && bytes[i + 1] == b'>' {
                    step = 2;
                }
                let rest = command[i + step..].trim_start();
                if let Some(target) = rest
                    .split(|c: char| c.is_whitespace() || matches!(c, ';' | '&' | '|' | '<' | '>'))
                    .next()
                {
                    if !target.is_empty() && !target.starts_with('&') {
                        redirects.push(target.trim_matches(['"', '\'']).to_string());
                    }
                }
                cur.push_str(&command[i..i + step]);
                i += step;
                continue;
            }
        }

        cur.push(ch);
        i += 1;
    }

    if in_single || in_double || in_backtick || escape || paren_depth > 0 {
        return Err("unclosed quote, escape, or subshell fails closed".into());
    }

    if !cur.trim().is_empty() {
        segments.push(SegmentInfo {
            text: cur.trim().to_string(),
            has_pipe_after: false,
            has_substitution,
            redirects,
        });
    }

    let _ = has_pipe;
    Ok(segments)
}

#[derive(Debug, Clone)]
pub struct SegmentInfo {
    pub text: String,
    pub has_pipe_after: bool,
    pub has_substitution: bool,
    pub redirects: Vec<String>,
}

/// Tokenize one command segment honoring single/double quotes and backslash escapes.
pub fn tokenize_segment(segment: &str) -> std::result::Result<Vec<String>, String> {
    let mut tokens = Vec::new();
    let mut cur = String::new();
    let mut has_token = false;
    let mut in_single = false;
    let mut in_double = false;
    let mut escape = false;

    for ch in segment.chars() {
        if escape {
            cur.push(ch);
            has_token = true;
            escape = false;
            continue;
        }
        if ch == '\\' && !in_single {
            escape = true;
            has_token = true;
            continue;
        }
        if ch == '\'' && !in_double {
            in_single = !in_single;
            has_token = true;
            continue;
        }
        if ch == '"' && !in_single {
            in_double = !in_double;
            has_token = true;
            continue;
        }
        if ch.is_whitespace() && !in_single && !in_double {
            if has_token {
                tokens.push(std::mem::take(&mut cur));
                has_token = false;
            }
            continue;
        }
        cur.push(ch);
        has_token = true;
    }

    if escape || in_single || in_double {
        return Err("unterminated quote or trailing escape".into());
    }
    if has_token {
        tokens.push(cur);
    }
    Ok(tokens)
}

/// Classify a full shell command line across quote-aware segments and recursive wrappers.
pub fn classify_shell(command: &str) -> ShellClassification {
    classify_shell_depth(command, 0)
}

fn classify_shell_depth(command: &str, depth: u8) -> ShellClassification {
    let trimmed = command.trim();
    if trimmed.is_empty() {
        return ShellClassification {
            mutation: MutationLevel::None,
            reasons: vec!["empty command".into()],
            executable: String::new(),
            argv: Vec::new(),
            paths: Vec::new(),
            network: false,
        };
    }
    if depth > 2 {
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec!["nested shell recursion limit fails closed".into()],
            executable: String::new(),
            argv: Vec::new(),
            paths: Vec::new(),
            network: false,
        };
    }

    let segments = match split_shell_segments_quote_aware(trimmed) {
        Ok(segs) => segs,
        Err(reason) => {
            return ShellClassification {
                mutation: MutationLevel::Mutation,
                reasons: vec![reason],
                executable: String::new(),
                argv: Vec::new(),
                paths: Vec::new(),
                network: false,
            };
        }
    };

    let mut worst = MutationLevel::None;
    let mut reasons = Vec::new();
    let mut best_exec = String::new();
    let mut best_argv = Vec::new();
    let mut paths = Vec::new();
    let mut network = false;
    let mut saw_pipe = false;

    for seg in &segments {
        if seg.has_pipe_after {
            saw_pipe = true;
            if worst < MutationLevel::Mutation {
                worst = MutationLevel::Mutation;
            }
            reasons.push("pipeline connects multiple processes".into());
        }
        if seg.has_substitution {
            if worst < MutationLevel::Mutation {
                worst = MutationLevel::Mutation;
            }
            reasons.push("command or process substitution executes nested code".into());
        }
        for r in &seg.redirects {
            if worst < MutationLevel::Mutation {
                worst = MutationLevel::Mutation;
            }
            reasons.push("redirection modifies or reads outside argv".into());
            if !paths.contains(r) {
                paths.push(r.clone());
            }
        }

        let seg_res = classify_segment(&seg.text, depth);
        if seg_res.network {
            network = true;
        }
        for p in seg_res.paths {
            if !paths.contains(&p) {
                paths.push(p);
            }
        }
        if seg_res.mutation >= worst {
            worst = seg_res.mutation;
            if !seg_res.executable.is_empty() {
                best_exec = seg_res.executable;
                best_argv = seg_res.argv;
            }
        }
        for r in seg_res.reasons {
            if !reasons.contains(&r) {
                reasons.push(r);
            }
        }
    }

    if network && saw_pipe && worst < MutationLevel::Destructive {
        worst = MutationLevel::Destructive;
        reasons.push("network fetch piped to downstream command".into());
    }

    ShellClassification {
        mutation: worst,
        reasons,
        executable: best_exec,
        argv: best_argv,
        paths,
        network,
    }
}

fn classify_segment(segment: &str, depth: u8) -> ShellClassification {
    let raw_argv = match tokenize_segment(segment) {
        Ok(t) => t,
        Err(reason) => {
            return ShellClassification {
                mutation: MutationLevel::Mutation,
                reasons: vec![reason],
                executable: String::new(),
                argv: Vec::new(),
                paths: Vec::new(),
                network: false,
            };
        }
    };

    if raw_argv.is_empty() {
        return ShellClassification {
            mutation: MutationLevel::None,
            reasons: vec!["empty segment".into()],
            executable: String::new(),
            argv: Vec::new(),
            paths: Vec::new(),
            network: false,
        };
    }

    // Strip inline redirects from tokens before binary dispatch.
    let argv: Vec<String> = raw_argv
        .into_iter()
        .filter(|tok| !matches!(tok.as_str(), ">" | ">>" | "<" | "2>" | "2>>" | "&>" | "&>>"))
        .collect();
    if argv.is_empty() {
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec!["redirect-only segment".into()],
            executable: String::new(),
            argv: Vec::new(),
            paths: Vec::new(),
            network: false,
        };
    }

    let (stripped, dangerous_env, unknown_wrapper_flag) = strip_wrappers(&argv);
    if let Some(flag) = unknown_wrapper_flag {
        return ShellClassification {
            mutation: MutationLevel::Destructive,
            reasons: vec![format!(
                "unrecognized wrapper flag '{flag}' fails closed to destructive"
            )],
            executable: flag,
            argv: stripped,
            paths: Vec::new(),
            network: false,
        };
    }
    if stripped.is_empty() {
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec!["wrapper-only command fails closed".into()],
            executable: String::new(),
            argv: Vec::new(),
            paths: Vec::new(),
            network: false,
        };
    }

    let mut res = classify_binary(&stripped, depth);
    if !dangerous_env.is_empty() && res.mutation < MutationLevel::Mutation {
        res.mutation = MutationLevel::Mutation;
        res.reasons.push(format!(
            "dangerous environment override ({}) can execute arbitrary code",
            dangerous_env.join(", ")
        ));
    }
    res
}

fn basename(tok: &str) -> String {
    let base = tok
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or(tok)
        .to_ascii_lowercase();
    base.strip_suffix(".exe").unwrap_or(&base).to_string()
}

fn strip_wrappers(argv: &[String]) -> (Vec<String>, Vec<String>, Option<String>) {
    let mut rest = argv.to_vec();
    let mut dangerous = Vec::new();
    let mut wrapper_seen = false;

    while let Some(head) = rest.first().cloned() {
        if let Some((var, _)) = head.split_once('=') {
            if !var.is_empty() && !var.starts_with('-') && !var.contains('/') {
                if DANGEROUS_ENV_VARS.contains(&var.to_ascii_uppercase().as_str()) {
                    dangerous.push(var.to_string());
                }
                rest.remove(0);
                continue;
            }
        }
        let base = basename(&head);
        if WRAPPERS.contains(&base.as_str()) {
            wrapper_seen = true;
            rest.remove(0);
            while let Some(opt) = rest.first().cloned() {
                if opt == "--" {
                    rest.remove(0);
                    break;
                }
                if !opt.starts_with('-') {
                    break;
                }
                let takes_arg = matches!(
                    (base.as_str(), opt.as_str()),
                    (
                        "env",
                        "-u" | "--unset" | "-C" | "--chdir" | "-S" | "--split-string" | "-a"
                    ) | (
                        "sudo",
                        "-u" | "--user"
                            | "-g"
                            | "--group"
                            | "-h"
                            | "--host"
                            | "-C"
                            | "-D"
                            | "--chdir"
                    ) | ("nice", "-n" | "--adjustment")
                        | (
                            "stdbuf",
                            "-i" | "-o" | "-e" | "--input" | "--output" | "--error"
                        )
                        | ("time", "-f" | "--format" | "-o" | "--output")
                );
                if takes_arg && rest.len() > 1 {
                    rest.drain(0..2);
                    continue;
                }
                let known_flag = matches!(
                    (base.as_str(), opt.as_str()),
                    (
                        "env",
                        "-i" | "--ignore-environment" | "-0" | "--null" | "-v"
                    ) | (
                        "sudo",
                        "-n" | "--non-interactive"
                            | "-E"
                            | "--preserve-env"
                            | "-H"
                            | "-P"
                            | "-S"
                            | "-b"
                            | "-k"
                            | "-K"
                    ) | ("command", "-p" | "-v" | "-V")
                        | ("time", "-p" | "-v" | "-a")
                        | ("nohup", "--help" | "--version")
                ) || opt.starts_with("-n")
                    || opt.starts_with("-o")
                    || opt.starts_with("-i")
                    || opt.starts_with("-e")
                    || (base == "nice" && opt[1..].chars().all(|c| c.is_ascii_digit()));
                if known_flag {
                    rest.remove(0);
                    continue;
                }
                return (rest, dangerous, Some(opt));
            }
            continue;
        }
        break;
    }

    if wrapper_seen && rest.first().is_some_and(|t| t.starts_with('-')) {
        let flag = rest[0].clone();
        return (rest, dangerous, Some(flag));
    }

    (rest, dangerous, None)
}

fn classify_binary(argv: &[String], depth: u8) -> ShellClassification {
    let bin = basename(&argv[0]);
    let rest = &argv[1..];
    let mut paths = Vec::new();
    let network = matches!(
        bin.as_str(),
        "curl" | "wget" | "ssh" | "scp" | "rsync" | "nc"
    );

    if DESTRUCTIVE_BINARIES.contains(&bin.as_str()) {
        if matches!(
            bin.as_str(),
            "rm" | "mv" | "dd" | "truncate" | "tee" | "chmod" | "chown" | "del" | "rmdir"
        ) {
            collect_path_operands(rest, &mut paths);
        }
        return ShellClassification {
            mutation: MutationLevel::Destructive,
            reasons: vec![format!(
                "'{bin}' is a destructive or network-capable binary"
            )],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network,
        };
    }

    if bin == "git" {
        return classify_git(argv, rest);
    }

    if bin == "find" {
        let destructive = rest.iter().any(|a| {
            matches!(
                a.as_str(),
                "-delete" | "-exec" | "-execdir" | "-ok" | "-okdir" | "-fls" | "-fprint"
            ) || a.starts_with("-exec")
                || a.starts_with("-ok")
        });
        return ShellClassification {
            mutation: if destructive {
                MutationLevel::Destructive
            } else {
                MutationLevel::None
            },
            reasons: vec![if destructive {
                "find -delete/-exec mutates or executes".into()
            } else {
                "find query is read-only".into()
            }],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if bin == "sed" {
        let inplace = rest.iter().any(|a| {
            a == "--in-place"
                || a.starts_with("--in-place=")
                || (a.starts_with('-') && !a.starts_with("--") && a.contains('i'))
        });
        let has_file_prog = rest.iter().any(|a| a == "-f" || a == "--file");
        let writes_or_exec = rest.iter().any(|a| {
            !a.starts_with('-')
                && (a.contains("/w")
                    || a.contains(";w")
                    || a.contains("/e")
                    || a.contains(";e")
                    || a.ends_with("w"))
        });
        if inplace {
            for a in rest {
                if !a.starts_with('-') && a.contains('.') {
                    paths.push(a.clone());
                }
            }
        }
        let mutates = inplace || has_file_prog || writes_or_exec;
        return ShellClassification {
            mutation: if mutates {
                MutationLevel::Mutation
            } else {
                MutationLevel::None
            },
            reasons: vec![if mutates {
                "sed in-place/file/write-command mutates state".into()
            } else {
                "sed text filter without -i is read-only".into()
            }],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if bin == "xargs" && depth < 2 {
        let tail: Vec<String> = rest
            .iter()
            .filter(|a| !a.starts_with('-') && *a != "--")
            .cloned()
            .collect();
        if !tail.is_empty() {
            let inner = classify_shell_depth(&tail.join(" "), depth + 1);
            let level = inner.mutation.max(MutationLevel::Mutation);
            return ShellClassification {
                mutation: level,
                reasons: vec![format!("xargs executes: {}", inner.reasons.join("; "))],
                executable: bin,
                argv: argv.to_vec(),
                paths: inner.paths,
                network: inner.network,
            };
        }
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec!["xargs executes commands".into()],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if matches!(
        bin.as_str(),
        "sh" | "bash"
            | "zsh"
            | "powershell"
            | "pwsh"
            | "cmd"
            | "python"
            | "python3"
            | "node"
            | "deno"
            | "ruby"
            | "perl"
    ) {
        if rest
            .first()
            .is_some_and(|f| matches!(f.as_str(), "--version" | "-V" | "-h" | "--help"))
        {
            return ShellClassification {
                mutation: MutationLevel::None,
                reasons: vec![format!("{bin} version/help query")],
                executable: bin,
                argv: argv.to_vec(),
                paths,
                network: false,
            };
        }
        if rest.len() >= 2
            && matches!(
                rest[0].as_str(),
                "-c" | "-e" | "--eval" | "/c" | "/C" | "-Command"
            )
            && depth < 2
        {
            let inner = classify_shell_depth(&rest[1], depth + 1);
            let level = inner.mutation.max(MutationLevel::Mutation);
            return ShellClassification {
                mutation: level,
                reasons: vec![format!("{bin} {} runs nested code", rest[0])],
                executable: bin,
                argv: argv.to_vec(),
                paths: inner.paths,
                network: inner.network,
            };
        }
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec![format!("{bin} executes code or interpreter script")],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if matches!(
        bin.as_str(),
        "cargo" | "npm" | "pnpm" | "yarn" | "pip" | "pip3" | "go" | "dotnet"
    ) {
        let verb = rest.first().map(|s| s.as_str()).unwrap_or("");
        let ro = matches!(
            verb,
            "" | "ls" | "list" | "view" | "show" | "freeze" | "--version" | "version" | "--help"
        );
        return ShellClassification {
            mutation: if ro {
                MutationLevel::None
            } else {
                MutationLevel::Mutation
            },
            reasons: vec![if ro {
                format!("{bin} {verb} is read-only")
            } else {
                format!("{bin} {verb} builds/tests/modifies state")
            }],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if bin == "rg" && rest.iter().any(|a| a == "--pre" || a.starts_with("--pre=")) {
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec!["rg --pre invokes external program".into()],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if READ_BINARIES.contains(&bin.as_str()) {
        return ShellClassification {
            mutation: MutationLevel::None,
            reasons: vec![format!("{bin} is read-only")],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    if WRITE_BINARIES.contains(&bin.as_str()) {
        collect_path_operands(rest, &mut paths);
        return ShellClassification {
            mutation: MutationLevel::Mutation,
            reasons: vec![format!("{bin} writes or modifies workspace files")],
            executable: bin,
            argv: argv.to_vec(),
            paths,
            network: false,
        };
    }

    ShellClassification {
        mutation: MutationLevel::Mutation,
        reasons: vec![format!("unknown executable '{bin}' fails closed")],
        executable: bin,
        argv: argv.to_vec(),
        paths,
        network: false,
    }
}

fn collect_path_operands(rest: &[String], paths: &mut Vec<String>) {
    for arg in rest {
        if arg == "--" || arg.starts_with('-') || arg.contains("://") {
            continue;
        }
        if arg.starts_with('/') && arg.len() <= 3 && !arg[1..].contains('/') {
            continue;
        }
        if !paths.contains(arg) {
            paths.push(arg.clone());
        }
    }
}

fn classify_git(argv: &[String], rest: &[String]) -> ShellClassification {
    let mut idx = 0usize;
    let mut git_paths = Vec::new();
    while idx < rest.len() {
        let tok = rest[idx].as_str();
        if tok == "-c" && idx + 1 < rest.len() {
            let key = rest[idx + 1]
                .split('=')
                .next()
                .unwrap_or("")
                .to_ascii_lowercase();
            if [
                "external",
                "pager",
                "command",
                "fsmonitor",
                "editor",
                "helper",
                "alias.",
                "hook",
                "askpass",
            ]
            .iter()
            .any(|k| key.contains(k))
            {
                return ShellClassification {
                    mutation: MutationLevel::Mutation,
                    reasons: vec!["git -c configures code-executing helper".into()],
                    executable: "git".into(),
                    argv: argv.to_vec(),
                    paths: git_paths,
                    network: false,
                };
            }
            idx += 2;
        } else if matches!(tok, "-C" | "--git-dir" | "--work-tree") && idx + 1 < rest.len() {
            git_paths.push(rest[idx + 1].clone());
            idx += 2;
        } else if tok.starts_with("--git-dir=") || tok.starts_with("--work-tree=") {
            if let Some((_, p)) = tok.split_once('=') {
                git_paths.push(p.to_string());
            }
            idx += 1;
        } else if tok.starts_with('-') {
            idx += 1;
        } else {
            break;
        }
    }

    let sub = rest.get(idx).map(|s| s.as_str()).unwrap_or("");
    let sub_args = if idx < rest.len() {
        &rest[idx + 1..]
    } else {
        &[]
    };

    if matches!(sub, "reset" | "clean" | "checkout" | "restore" | "rm") {
        return ShellClassification {
            mutation: MutationLevel::Destructive,
            reasons: vec![format!("git {sub} discards or deletes state")],
            executable: "git".into(),
            argv: argv.to_vec(),
            paths: git_paths,
            network: false,
        };
    }

    if sub == "branch" {
        let destructive = sub_args.iter().any(|a| {
            matches!(
                a.as_str(),
                "-d" | "-D" | "--delete" | "-m" | "-M" | "--move" | "-f" | "--force"
            )
        });
        if destructive {
            return ShellClassification {
                mutation: MutationLevel::Destructive,
                reasons: vec!["git branch delete/rename/force alters refs".into()],
                executable: "git".into(),
                argv: argv.to_vec(),
                paths: git_paths,
                network: false,
            };
        }
        let has_positional = sub_args.iter().any(|a| !a.starts_with('-'));
        return ShellClassification {
            mutation: if has_positional {
                MutationLevel::Mutation
            } else {
                MutationLevel::None
            },
            reasons: vec!["git branch query or creation".into()],
            executable: "git".into(),
            argv: argv.to_vec(),
            paths: git_paths,
            network: false,
        };
    }

    if sub == "stash" {
        let verb = sub_args.first().map(|s| s.as_str()).unwrap_or("push");
        let level = match verb {
            "drop" | "clear" => MutationLevel::Destructive,
            "list" | "show" => MutationLevel::None,
            _ => MutationLevel::Mutation,
        };
        return ShellClassification {
            mutation: level,
            reasons: vec![format!("git stash {verb}")],
            executable: "git".into(),
            argv: argv.to_vec(),
            paths: git_paths,
            network: false,
        };
    }

    if sub == "worktree" {
        let verb = sub_args.first().map(|s| s.as_str()).unwrap_or("");
        let level = match verb {
            "remove" => MutationLevel::Destructive,
            "list" => MutationLevel::None,
            _ => MutationLevel::Mutation,
        };
        return ShellClassification {
            mutation: level,
            reasons: vec![format!("git worktree {verb}")],
            executable: "git".into(),
            argv: argv.to_vec(),
            paths: git_paths,
            network: false,
        };
    }

    if matches!(sub, "status" | "diff" | "log" | "show" | "rev-parse") {
        let writes = sub_args
            .iter()
            .any(|a| a == "--output" || a.starts_with("--output=") || a == "--ext-diff");
        return ShellClassification {
            mutation: if writes {
                MutationLevel::Mutation
            } else {
                MutationLevel::None
            },
            reasons: vec![format!("git {sub}")],
            executable: "git".into(),
            argv: argv.to_vec(),
            paths: git_paths,
            network: false,
        };
    }

    ShellClassification {
        mutation: MutationLevel::Mutation,
        reasons: vec![format!("git {sub} mutates repository or fails closed")],
        executable: "git".into(),
        argv: argv.to_vec(),
        paths: git_paths,
        network: false,
    }
}

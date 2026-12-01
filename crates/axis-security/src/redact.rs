use serde_json::Value;

const TOKEN_PREFIXES: &[&str] = &[
    "sk_live_",
    "sk_test_",
    "sk-",
    "rk_live_",
    "pk_live_",
    "ghp_",
    "gho_",
    "github_pat_",
    "AIza",
    "AKIA",
    "xoxb-",
    "xoxp-",
];

const KEY_MARKERS: &[&str] = &[
    "authorization: bearer ",
    "authorization: basic ",
    "bearer ",
    "api_key=",
    "apikey=",
    "token=",
    "secret=",
    "password=",
    "passwd=",
    "private_key=",
    "authorization:",
];

/// Redact common API tokens, bearer headers, key-value credentials, and PEM blocks from text.
pub fn redact_secrets(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut in_pem = false;

    for (line_idx, line) in input.lines().enumerate() {
        if line_idx > 0 {
            out.push('\n');
        }
        let trimmed = line.trim();
        if trimmed.contains("BEGIN ") && trimmed.contains("PRIVATE KEY") {
            in_pem = true;
            out.push_str("[REDACTED_PRIVATE_KEY]");
            continue;
        }
        if in_pem {
            if trimmed.contains("END ") && trimmed.contains("PRIVATE KEY") {
                in_pem = false;
            }
            continue;
        }
        out.push_str(&redact_line(line));
    }
    out
}

fn redact_line(line: &str) -> String {
    let mut result = line.to_string();

    // Redact prefixed secret tokens.
    for prefix in TOKEN_PREFIXES {
        let mut search_from = 0usize;
        while let Some(rel_pos) = result[search_from..].find(prefix) {
            let pos = search_from + rel_pos;
            let end = result[pos..]
                .find(|c: char| {
                    c.is_whitespace() || matches!(c, '"' | '\'' | ',' | ';' | '&' | ')' | '}')
                })
                .map(|rel| pos + rel)
                .unwrap_or(result.len());
            if end - pos > prefix.len() + 4 {
                result.replace_range(pos..end, "[REDACTED_SECRET]");
                search_from = pos + "[REDACTED_SECRET]".len();
            } else {
                search_from = end.max(pos + prefix.len());
            }
        }
    }

    // Redact key=value and Authorization/Bearer credentials case-insensitively.
    loop {
        let lower = result.to_ascii_lowercase();
        let mut matched: Option<(usize, usize)> = None;
        for marker in KEY_MARKERS {
            let mut search_from = 0usize;
            while let Some(rel_pos) = lower[search_from..].find(marker) {
                let pos = search_from + rel_pos;
                let val_start = pos + marker.len();
                let rest = &result[val_start..];
                let trimmed_start = rest.len() - rest.trim_start().len();
                let actual_start = val_start + trimmed_start;
                let rest_lower = lower[actual_start..].trim_start();
                if result[actual_start..].starts_with("[REDACTED")
                    || (*marker == "authorization:"
                        && (rest_lower.starts_with("bearer [redacted")
                            || rest_lower.starts_with("basic [redacted")))
                {
                    search_from = val_start;
                    continue;
                }
                let val_end = result[actual_start..]
                    .find(|c: char| c.is_whitespace() || matches!(c, '"' | '\'' | ',' | ';' | '&'))
                    .map(|rel| actual_start + rel)
                    .unwrap_or(result.len());
                if val_end > actual_start {
                    matched = Some((actual_start, val_end));
                    break;
                }
                search_from = val_start;
            }
            if matched.is_some() {
                break;
            }
        }
        match matched {
            Some((s, e)) => result.replace_range(s..e, "[REDACTED]"),
            None => break,
        }
    }

    result
}

pub fn redact_value(val: &Value) -> Value {
    match val {
        Value::String(s) => Value::String(redact_secrets(s)),
        Value::Array(arr) => Value::Array(arr.iter().map(redact_value).collect()),
        Value::Object(map) => Value::Object(
            map.iter()
                .map(|(k, v)| (k.clone(), redact_value(v)))
                .collect(),
        ),
        other => other.clone(),
    }
}

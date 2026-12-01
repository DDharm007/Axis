use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::path::Path;

/// Prioritized language analyzers plus deterministic structural fallback.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Language {
    Rust,
    TypeScript,
    JavaScript,
    Python,
    Go,
    Java,
    C,
    Cpp,
    CSharp,
    Fallback(String),
}

impl Language {
    pub fn label(&self) -> String {
        match self {
            Self::Rust => "Rust".into(),
            Self::TypeScript => "TypeScript".into(),
            Self::JavaScript => "JavaScript".into(),
            Self::Python => "Python".into(),
            Self::Go => "Go".into(),
            Self::Java => "Java".into(),
            Self::C => "C".into(),
            Self::Cpp => "C++".into(),
            Self::CSharp => "C#".into(),
            Self::Fallback(ext) => {
                if ext.is_empty() {
                    "Other".into()
                } else {
                    format!("Other(.{ext})")
                }
            }
        }
    }
}

pub fn detect_language(path: &Path) -> Option<Language> {
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_ascii_lowercase())?;

    let lang = match ext.as_str() {
        "rs" => Language::Rust,
        "ts" | "tsx" | "mts" | "cts" => Language::TypeScript,
        "js" | "jsx" | "mjs" | "cjs" => Language::JavaScript,
        "py" | "pyi" => Language::Python,
        "go" => Language::Go,
        "java" => Language::Java,
        "c" | "h" => Language::C,
        "cpp" | "cc" | "cxx" | "hpp" | "hh" | "hxx" => Language::Cpp,
        "cs" => Language::CSharp,
        "rb" | "php" | "swift" | "kt" | "kts" | "scala" | "sh" | "ps1" | "sql" | "yaml" | "yml"
        | "toml" | "json" | "md" => Language::Fallback(ext),
        _ => return None,
    };
    Some(lang)
}

pub fn is_source_language(lang: &Language) -> bool {
    !matches!(lang, Language::Fallback(_))
}

pub fn extract_symbols(lang: &Language, source: &str) -> Vec<String> {
    let mut found = BTreeSet::new();
    for raw in source.lines() {
        let line = raw.trim();
        if line.is_empty() || line.starts_with("//") || line.starts_with('#') {
            continue;
        }
        match lang {
            Language::Rust => {
                let stripped = strip_rust_vis(line);
                for kw in ["fn ", "struct ", "enum ", "trait ", "mod ", "type "] {
                    if let Some(rest) = stripped.strip_prefix(kw) {
                        if let Some(ident) = first_ident(rest) {
                            found.insert(ident);
                        }
                    }
                }
            }
            Language::TypeScript | Language::JavaScript => {
                let mut s = line;
                for prefix in ["export ", "default ", "async ", "declare ", "abstract "] {
                    if let Some(rest) = s.strip_prefix(prefix) {
                        s = rest.trim_start();
                    }
                }
                for kw in [
                    "function ",
                    "class ",
                    "interface ",
                    "type ",
                    "enum ",
                    "const ",
                ] {
                    if let Some(rest) = s.strip_prefix(kw) {
                        if let Some(ident) = first_ident(rest) {
                            found.insert(ident);
                        }
                    }
                }
            }
            Language::Python => {
                let s = line.strip_prefix("async ").unwrap_or(line).trim_start();
                for kw in ["def ", "class "] {
                    if let Some(rest) = s.strip_prefix(kw) {
                        if let Some(ident) = first_ident(rest) {
                            found.insert(ident);
                        }
                    }
                }
            }
            Language::Go => {
                if let Some(rest) = line.strip_prefix("func ") {
                    let after_recv = if rest.starts_with('(') {
                        rest.split_once(')')
                            .map(|(_, r)| r.trim_start())
                            .unwrap_or("")
                    } else {
                        rest
                    };
                    if let Some(ident) = first_ident(after_recv) {
                        found.insert(ident);
                    }
                } else if let Some(rest) = line.strip_prefix("type ") {
                    if let Some(ident) = first_ident(rest) {
                        found.insert(ident);
                    }
                }
            }
            Language::Java | Language::CSharp => {
                let tokens: Vec<&str> = line.split_whitespace().collect();
                for (idx, tok) in tokens.iter().enumerate() {
                    if matches!(*tok, "class" | "interface" | "enum" | "record" | "struct") {
                        if let Some(next) = tokens.get(idx + 1) {
                            if let Some(ident) = first_ident(next) {
                                found.insert(ident);
                            }
                        }
                    }
                }
                if line.contains('(')
                    && !line.contains(';')
                    && !line.starts_with("if")
                    && !line.starts_with("for")
                    && !line.starts_with("while")
                {
                    if let Some(before_paren) = line.split('(').next() {
                        if let Some(last) = before_paren.split_whitespace().last() {
                            if let Some(ident) = first_ident(last) {
                                if !matches!(
                                    ident.as_str(),
                                    "if" | "for" | "while" | "switch" | "catch" | "return" | "new"
                                ) {
                                    found.insert(ident);
                                }
                            }
                        }
                    }
                }
            }
            Language::C | Language::Cpp => {
                for kw in ["struct ", "class ", "enum ", "namespace "] {
                    if let Some(rest) = line.strip_prefix(kw) {
                        if let Some(ident) = first_ident(rest) {
                            found.insert(ident);
                        }
                    }
                }
                if !line.starts_with('#')
                    && line.contains('(')
                    && (line.ends_with('{') || line.ends_with(')'))
                    && !line.contains("if ")
                    && !line.contains("for ")
                    && !line.contains("while ")
                {
                    if let Some(before_paren) = line.split('(').next() {
                        if let Some(last) = before_paren.split_whitespace().last() {
                            let clean = last.trim_start_matches(['*', '&']);
                            if let Some(ident) = first_ident(clean) {
                                found.insert(ident);
                            }
                        }
                    }
                }
            }
            Language::Fallback(_) => {
                // Structural fallback: capture headings or top-level function/def patterns.
                for kw in ["def ", "fn ", "function ", "class "] {
                    if let Some(rest) = line.strip_prefix(kw) {
                        if let Some(ident) = first_ident(rest) {
                            found.insert(ident);
                        }
                    }
                }
            }
        }
        if found.len() >= 200 {
            break;
        }
    }
    found.into_iter().collect()
}

pub fn extract_imports(lang: &Language, source: &str) -> Vec<String> {
    let mut found = BTreeSet::new();
    for raw in source.lines() {
        let line = raw.trim();
        match lang {
            Language::Rust => {
                if let Some(rest) = line.strip_prefix("use ") {
                    let target = rest.trim_end_matches(';').trim();
                    if !target.is_empty() {
                        found.insert(target.to_string());
                    }
                } else if let Some(rest) = line.strip_prefix("mod ") {
                    let target = rest.trim_end_matches(';').trim();
                    if !target.is_empty() && !target.contains('{') {
                        found.insert(target.to_string());
                    }
                }
            }
            Language::TypeScript | Language::JavaScript => {
                if line.starts_with("import ") || line.starts_with("export ") {
                    if let Some(from_idx) = line.find(" from ") {
                        if let Some(q) = extract_quoted(&line[from_idx + 6..]) {
                            found.insert(q);
                        }
                    } else if let Some(q) = extract_quoted(line) {
                        found.insert(q);
                    }
                } else if let Some(req_idx) = line.find("require(") {
                    if let Some(q) = extract_quoted(&line[req_idx + 8..]) {
                        found.insert(q);
                    }
                }
            }
            Language::Python => {
                if let Some(rest) = line.strip_prefix("import ") {
                    for part in rest.split(',') {
                        let name = part.split_whitespace().next().unwrap_or("").trim();
                        if !name.is_empty() {
                            found.insert(name.to_string());
                        }
                    }
                } else if let Some(rest) = line.strip_prefix("from ") {
                    if let Some(mod_name) = rest.split_whitespace().next() {
                        found.insert(mod_name.to_string());
                    }
                }
            }
            Language::Go => {
                if line.starts_with('"') || line.starts_with("import \"") {
                    if let Some(q) = extract_quoted(line) {
                        found.insert(q);
                    }
                }
            }
            Language::Java => {
                if let Some(rest) = line.strip_prefix("import ") {
                    let clean = rest
                        .strip_prefix("static ")
                        .unwrap_or(rest)
                        .trim_end_matches(';')
                        .trim();
                    if !clean.is_empty() {
                        found.insert(clean.to_string());
                    }
                }
            }
            Language::C | Language::Cpp => {
                if let Some(rest) = line.strip_prefix("#include") {
                    let trimmed = rest.trim();
                    if let Some(q) = extract_quoted(trimmed) {
                        found.insert(q);
                    } else if let Some(inner) =
                        trimmed.strip_prefix('<').and_then(|s| s.strip_suffix('>'))
                    {
                        found.insert(inner.to_string());
                    }
                }
            }
            Language::CSharp => {
                if let Some(rest) = line.strip_prefix("using ") {
                    let clean = rest.trim_end_matches(';').trim();
                    if !clean.is_empty() && !clean.contains('(') {
                        found.insert(clean.to_string());
                    }
                }
            }
            Language::Fallback(_) => {}
        }
        if found.len() >= 200 {
            break;
        }
    }
    found.into_iter().collect()
}

fn strip_rust_vis(mut s: &str) -> &str {
    for prefix in [
        "pub(crate) ",
        "pub(super) ",
        "pub ",
        "async ",
        "unsafe ",
        "const ",
    ] {
        if let Some(rest) = s.strip_prefix(prefix) {
            s = rest.trim_start();
        }
    }
    s
}

fn first_ident(s: &str) -> Option<String> {
    let trimmed = s.trim_start();
    let ident: String = trimmed
        .chars()
        .take_while(|c| c.is_alphanumeric() || *c == '_')
        .collect();
    if ident.is_empty() || ident.chars().next().is_some_and(|c| c.is_ascii_digit()) {
        None
    } else {
        Some(ident)
    }
}

fn extract_quoted(s: &str) -> Option<String> {
    for q in ['"', '\''] {
        if let Some(start) = s.find(q) {
            if let Some(end) = s[start + 1..].find(q) {
                let val = &s[start + 1..start + 1 + end];
                if !val.is_empty() {
                    return Some(val.to_string());
                }
            }
        }
    }
    None
}

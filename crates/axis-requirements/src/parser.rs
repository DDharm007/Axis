use axis_core::{
    sha256_str, AmbiguityFlag, AxisError, ConflictItem, ExtractionKind, PromptRecord, ReqId,
    Requirement, RequirementCategory, RequirementPriority, Result, RunId, SourceSpan,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

/// Complete requirement extraction output tied to an immutable preserved prompt.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PromptAnalysis {
    pub prompt: PromptRecord,
    pub requirements: Vec<Requirement>,
    pub ambiguities: Vec<AmbiguityFlag>,
    pub conflicts: Vec<ConflictItem>,
    pub silent_drop_check_passed: bool,
    pub uncovered_spans: Vec<SourceSpan>,
}

/// Preserve the raw prompt verbatim and extract traceable requirements, constraints,
/// prohibitions, preferences, dependencies, ambiguities, and contradictions.
pub fn analyze_prompt(
    run_id: RunId,
    raw_prompt: &str,
    source_label: &str,
) -> Result<PromptAnalysis> {
    if raw_prompt.trim().is_empty() {
        return Err(AxisError::PromptPreservation(
            "cannot analyze an empty prompt".into(),
        ));
    }

    let prompt = PromptRecord {
        run_id,
        raw_text: raw_prompt.to_string(),
        sha256: sha256_str(raw_prompt),
        source_label: source_label.to_string(),
        captured_at: Utc::now(),
    };

    let segments = segment_prompt(raw_prompt);
    let mut requirements = Vec::new();
    let mut ambiguities = Vec::new();
    let mut active_heading = String::new();
    let mut req_counter = 1usize;

    for seg in &segments {
        if seg.is_heading {
            active_heading = seg.text.clone();
            // Headings with substantive directives or constraints also become requirements if imperative;
            // otherwise they enrich section context for subsequent clauses.
            if !looks_imperative_or_normative(&seg.text) {
                continue;
            }
        }

        let category = classify_category(&seg.text, &active_heading);
        let priority = classify_priority(&seg.text, category);
        let title = build_title(&seg.text, &active_heading);
        let req_id = ReqId::new(format!("REQ-{req_counter:03}"));
        req_counter += 1;

        let (ambiguous, ambiguity_reason) = detect_ambiguity(&seg.text);
        if ambiguous {
            if let Some(reason) = &ambiguity_reason {
                ambiguities.push(AmbiguityFlag {
                    req_id: req_id.clone(),
                    reason: reason.clone(),
                    span: seg.span.clone(),
                });
            }
        }

        requirements.push(Requirement {
            id: req_id,
            title,
            text: seg.text.clone(),
            category,
            priority,
            extraction: ExtractionKind::Explicit,
            source_span: seg.span.clone(),
            depends_on: Vec::new(),
            ambiguous,
            ambiguity_reason,
            blocked: false,
            block_reason: None,
            mapped_execution_nodes: Vec::new(),
            mapped_verification_nodes: Vec::new(),
        });
    }

    // If the prompt contained only heading-like text without clauses, ensure at least one requirement exists.
    if requirements.is_empty() {
        let trimmed = raw_prompt.trim();
        let req_id = ReqId::new("REQ-001");
        let span = SourceSpan {
            start_byte: 0,
            end_byte: raw_prompt.len(),
            start_line: 1,
            end_line: raw_prompt.lines().count().max(1),
            excerpt: trimmed.to_string(),
        };
        let (ambiguous, ambiguity_reason) = detect_ambiguity(trimmed);
        if ambiguous {
            if let Some(reason) = &ambiguity_reason {
                ambiguities.push(AmbiguityFlag {
                    req_id: req_id.clone(),
                    reason: reason.clone(),
                    span: span.clone(),
                });
            }
        }
        requirements.push(Requirement {
            id: req_id,
            title: build_title(trimmed, ""),
            text: trimmed.to_string(),
            category: classify_category(trimmed, ""),
            priority: classify_priority(trimmed, RequirementCategory::Functional),
            extraction: ExtractionKind::Explicit,
            source_span: span,
            depends_on: Vec::new(),
            ambiguous,
            ambiguity_reason,
            blocked: false,
            block_reason: None,
            mapped_execution_nodes: Vec::new(),
            mapped_verification_nodes: Vec::new(),
        });
    }

    // Derive implicit verification expectation if functional changes exist without any explicit verification/test requirement.
    let has_mutating_req = requirements.iter().any(|r| {
        matches!(
            r.category,
            RequirementCategory::Functional | RequirementCategory::ExpectedBehavior
        )
    });
    let has_verif_req = requirements
        .iter()
        .any(|r| r.category == RequirementCategory::AcceptanceCriterion);
    if has_mutating_req && !has_verif_req {
        let anchor_span = requirements[0].source_span.clone();
        let dep_ids: Vec<ReqId> = requirements
            .iter()
            .filter(|r| {
                matches!(
                    r.category,
                    RequirementCategory::Functional | RequirementCategory::ExpectedBehavior
                )
            })
            .map(|r| r.id.clone())
            .collect();
        let req_id = ReqId::new(format!("REQ-{req_counter:03}"));
        requirements.push(Requirement {
            id: req_id,
            title: "Implicit verification of functional changes".into(),
            text: "Verify all implemented functional changes with fresh passing tests or checks."
                .into(),
            category: RequirementCategory::AcceptanceCriterion,
            priority: RequirementPriority::Must,
            extraction: ExtractionKind::Implicit,
            source_span: anchor_span,
            depends_on: dep_ids,
            ambiguous: false,
            ambiguity_reason: None,
            blocked: false,
            block_reason: None,
            mapped_execution_nodes: Vec::new(),
            mapped_verification_nodes: Vec::new(),
        });
    }

    link_dependencies(&mut requirements);
    let conflicts = detect_conflicts(&requirements);

    let uncovered_spans = check_uncovered_spans(&segments, &requirements);
    let silent_drop_check_passed = uncovered_spans.is_empty();

    Ok(PromptAnalysis {
        prompt,
        requirements,
        ambiguities,
        conflicts,
        silent_drop_check_passed,
        uncovered_spans,
    })
}

#[derive(Debug, Clone)]
struct PromptSegment {
    text: String,
    span: SourceSpan,
    is_heading: bool,
}

fn segment_prompt(raw: &str) -> Vec<PromptSegment> {
    let mut segments = Vec::new();
    let mut line_start_byte = 0usize;

    for (line_idx, raw_line) in raw.split_inclusive('\n').enumerate() {
        let line_no = line_idx + 1;
        let line = raw_line.trim_end_matches(['\r', '\n']);
        let trimmed = line.trim();
        let line_len = raw_line.len();

        if trimmed.is_empty() || trimmed == "---" || trimmed.starts_with("```") {
            line_start_byte += line_len;
            continue;
        }

        let leading_ws = line.len() - line.trim_start().len();
        if let Some(heading_text) = strip_heading_prefix(trimmed) {
            let start_byte = line_start_byte + leading_ws;
            let end_byte = line_start_byte + line.len();
            segments.push(PromptSegment {
                text: heading_text.to_string(),
                span: SourceSpan {
                    start_byte,
                    end_byte,
                    start_line: line_no,
                    end_line: line_no,
                    excerpt: trimmed.to_string(),
                },
                is_heading: true,
            });
            line_start_byte += line_len;
            continue;
        }

        let clean_line = strip_list_prefix(trimmed);
        let sentences = split_sentences_carefully(clean_line);
        let mut subclauses = Vec::new();
        for sent in sentences {
            subclauses.extend(expand_dense_enumerations(sent));
        }
        let mut search_offset = 0usize;
        for clause in subclauses {
            let trimmed_clause = clause.trim();
            if trimmed_clause.is_empty() {
                continue;
            }
            let rel_pos = line[search_offset..]
                .find(trimmed_clause)
                .map(|p| search_offset + p)
                .unwrap_or(leading_ws);
            let start_byte = line_start_byte + rel_pos;
            let end_byte = (start_byte + trimmed_clause.len()).min(line_start_byte + line.len());
            search_offset = (rel_pos + trimmed_clause.len()).min(line.len());

            segments.push(PromptSegment {
                text: trimmed_clause.to_string(),
                span: SourceSpan {
                    start_byte,
                    end_byte,
                    start_line: line_no,
                    end_line: line_no,
                    excerpt: trimmed_clause.to_string(),
                },
                is_heading: false,
            });
        }

        line_start_byte += line_len;
    }

    segments
}

fn strip_heading_prefix(line: &str) -> Option<&str> {
    let hashes = line.bytes().take_while(|&b| b == b'#').count();
    if hashes > 0 && hashes <= 6 {
        let rest = line[hashes..].trim();
        if !rest.is_empty() {
            return Some(rest);
        }
    }
    if line.starts_with("**") && line.ends_with("**") && line.len() > 4 {
        let inner = line[2..line.len() - 2].trim();
        if !inner.is_empty() && !inner.contains("**") && inner.split_whitespace().count() <= 8 {
            return Some(inner);
        }
    }
    None
}

fn strip_list_prefix(line: &str) -> &str {
    let trimmed = line.trim();
    for prefix in ["- [ ] ", "- [x] ", "- [X] ", "- ", "* ", "• "] {
        if let Some(rest) = trimmed.strip_prefix(prefix) {
            return rest.trim();
        }
    }
    if let Some(idx) = trimmed.find(". ") {
        if idx > 0 && idx <= 4 && trimmed[..idx].chars().all(|c| c.is_ascii_digit()) {
            return trimmed[idx + 2..].trim();
        }
    }
    if let Some(idx) = trimmed.find(") ") {
        if idx > 0 && idx <= 4 && trimmed[..idx].chars().all(|c| c.is_ascii_digit()) {
            return trimmed[idx + 2..].trim();
        }
    }
    trimmed
}

/// Split sentences on `. `, `; `, or `! ` without breaking code paths, extensions, or version tags.
fn split_sentences_carefully(input: &str) -> Vec<&str> {
    let bytes = input.as_bytes();
    let mut out = Vec::new();
    let mut start = 0usize;
    let mut in_single = false;
    let mut in_double = false;
    let mut in_backtick = false;
    let mut i = 0usize;

    while i < bytes.len() {
        let b = bytes[i];
        match b {
            b'`' if !in_single && !in_double => in_backtick = !in_backtick,
            b'\'' if !in_double && !in_backtick => in_single = !in_single,
            b'"' if !in_single && !in_backtick => in_double = !in_double,
            b'.' | b';' | b'!' if !in_single && !in_double && !in_backtick => {
                let is_boundary = if i + 1 >= bytes.len() {
                    true
                } else {
                    bytes[i + 1].is_ascii_whitespace()
                };
                // Avoid splitting on e.g., i.e., v0.1.0, src/main.rs, or numeric decimals.
                let prev_is_digit = i > 0 && bytes[i - 1].is_ascii_digit();
                let next_is_digit = i + 1 < bytes.len() && bytes[i + 1].is_ascii_digit();
                let prefix_slice = &input[start..=i];
                let abbrev = prefix_slice.ends_with("e.g.")
                    || prefix_slice.ends_with("i.e.")
                    || prefix_slice.ends_with("etc.");
                let ordinal_prefix = {
                    let trimmed_num = prefix_slice.trim().trim_end_matches('.');
                    !trimmed_num.is_empty()
                        && trimmed_num.len() <= 4
                        && trimmed_num.chars().all(|c| c.is_ascii_digit())
                };

                if is_boundary && !(prev_is_digit && next_is_digit) && !abbrev && !ordinal_prefix {
                    let seg = input[start..=i].trim();
                    if !seg.is_empty() {
                        out.push(seg);
                    }
                    start = i + 1;
                }
            }
            _ => {}
        }
        i += 1;
    }

    if start < input.len() {
        let tail = input[start..].trim();
        if !tail.is_empty() {
            out.push(tail);
        }
    }
    out
}

/// Decompose dense single-paragraph capability enumerations (common in high-level SaaS briefs)
/// into traceable clauses without fragmenting short sentences or code/stack lists.
fn expand_dense_enumerations(sentence: &str) -> Vec<&str> {
    let trimmed = sentence.trim();
    if trimmed.len() < 110 {
        return vec![trimmed];
    }

    // Find an enumeration lead-in such as ", with ", ", including ", "including ", or ": "
    let lower = trimmed.to_ascii_lowercase();
    let split_anchor = [", with ", ", including ", ", featuring ", ": "]
        .iter()
        .filter_map(|marker| {
            lower.find(marker).map(|idx| {
                let prefix_end = idx;
                let list_start = idx + marker.len();
                (prefix_end, list_start)
            })
        })
        .next();

    let (prefix_end, list_start) = match split_anchor {
        Some(pair) => pair,
        None => {
            // Standalone dense comma-separated imperative sentence without explicit lead-in
            let comma_count = trimmed.matches(',').count();
            if comma_count >= 3 && !lower.contains("using react") {
                return split_comma_phrases(trimmed);
            }
            return vec![trimmed];
        }
    };

    let head = trimmed[..prefix_end].trim();
    let list_body = trimmed[list_start..].trim();
    let items = split_comma_phrases(list_body);
    if items.len() < 3 {
        return vec![trimmed];
    }

    let mut out = Vec::with_capacity(items.len() + 1);
    if !head.is_empty() {
        out.push(head);
    }
    out.extend(items);
    out
}

fn split_comma_phrases(input: &str) -> Vec<&str> {
    let bytes = input.as_bytes();
    let mut out = Vec::new();
    let mut start = 0usize;
    let mut in_backtick = false;
    let mut in_quote = false;
    let mut i = 0usize;

    while i < bytes.len() {
        match bytes[i] {
            b'`' if !in_quote => in_backtick = !in_backtick,
            b'"' if !in_backtick => in_quote = !in_quote,
            b',' if !in_backtick && !in_quote => {
                let seg = clean_conjunction_prefix(input[start..i].trim());
                if !seg.is_empty() {
                    out.push(seg);
                }
                start = i + 1;
            }
            _ => {}
        }
        i += 1;
    }

    if start < input.len() {
        let tail = clean_conjunction_prefix(input[start..].trim());
        if !tail.is_empty() {
            out.push(tail);
        }
    }
    out
}

fn clean_conjunction_prefix(s: &str) -> &str {
    let trimmed = s.trim();
    for prefix in ["and ", "or "] {
        if let Some(rest) = trimmed.strip_prefix(prefix) {
            let candidate = rest.trim();
            if candidate.split_whitespace().count() >= 1 {
                return candidate;
            }
        }
    }
    trimmed
}

fn looks_imperative_or_normative(text: &str) -> bool {
    let lower = text.to_ascii_lowercase();
    let cues = [
        "must",
        "never",
        "do not",
        "don't",
        "implement",
        "build",
        "fix",
        "add",
        "create",
        "update",
        "verify",
        "ensure",
        "support",
        "prevent",
        "preserve",
        "require",
        "release",
    ];
    cues.iter().any(|cue| lower.contains(cue))
}

fn classify_category(text: &str, heading: &str) -> RequirementCategory {
    let lower = text.to_ascii_lowercase();
    let heading_lower = heading.to_ascii_lowercase();

    if contains_any(
        &lower,
        &[
            "do not",
            "don't",
            "never",
            "must not",
            "forbidden",
            "prohibit",
            "prohibited",
            "avoid",
            "without modifying",
            "not include",
        ],
    ) {
        return RequirementCategory::Prohibition;
    }

    if heading_lower.contains("acceptance")
        || heading_lower.contains("criteria")
        || heading_lower.contains("verification")
        || contains_any(
            &lower,
            &[
                "acceptance",
                "verify",
                "verification",
                "test pass",
                "tests pass",
                "unit test",
                "integration test",
                "must pass",
                "should pass",
                "ensure that",
            ],
        )
    {
        return RequirementCategory::AcceptanceCriterion;
    }

    if heading_lower.contains("delivery")
        || heading_lower.contains("release")
        || contains_any(
            &lower,
            &[
                "release",
                "changelog",
                "mit license",
                "license file",
                "code_of_conduct",
                "contributing.md",
                "security.md",
                "tag v",
                "publish",
            ],
        )
    {
        return RequirementCategory::Delivery;
    }

    if contains_any(
        &lower,
        &[
            "latency",
            "performance",
            "security",
            "redaction",
            "redact",
            "deterministic",
            "persistence",
            "survive restart",
            "incremental",
            "isolation",
            "thread-safe",
            "sandbox",
        ],
    ) {
        return RequirementCategory::NonFunctional;
    }

    if contains_any(
        &lower,
        &[
            "must ",
            "only ",
            "constraint",
            "preserve",
            "keep ",
            "within ",
            "using ",
            "compatible with",
            "under mit",
        ],
    ) {
        return RequirementCategory::Constraint;
    }

    if contains_any(
        &lower,
        &[
            "return ", "reject ", "block ", "emit ", "report ", "output ", "when ", "if ",
        ],
    ) {
        return RequirementCategory::ExpectedBehavior;
    }

    RequirementCategory::Functional
}

fn classify_priority(text: &str, category: RequirementCategory) -> RequirementPriority {
    let lower = text.to_ascii_lowercase();
    if contains_any(
        &lower,
        &[
            "prefer",
            "ideally",
            "optionally",
            "optional",
            "nice to have",
            "if practical",
            "where practical",
            "could ",
            "may ",
        ],
    ) {
        return RequirementPriority::Preference;
    }
    if matches!(
        category,
        RequirementCategory::Prohibition | RequirementCategory::Constraint
    ) || contains_any(
        &lower,
        &[
            "must",
            "required",
            "mandatory",
            "never",
            "do not",
            "always",
            "critical",
        ],
    ) {
        return RequirementPriority::Must;
    }
    RequirementPriority::Should
}

fn detect_ambiguity(text: &str) -> (bool, Option<String>) {
    let lower = text.to_ascii_lowercase();

    let vague_terms = [
        (
            "appropriate",
            "vague qualifier 'appropriate' lacks measurable criteria",
        ),
        (
            "appropriately",
            "vague qualifier 'appropriately' lacks measurable criteria",
        ),
        (
            "properly",
            "vague qualifier 'properly' lacks concrete expected behavior",
        ),
        (
            "as needed",
            "open-ended phrase 'as needed' leaves scope undefined",
        ),
        ("somehow", "underspecified mechanism 'somehow'"),
        (
            "better",
            "relative term 'better' has no defined baseline or metric",
        ),
        ("stuff", "imprecise noun 'stuff'"),
        ("things", "imprecise noun 'things'"),
        (
            "etc.",
            "open-ended list marker 'etc.' leaves items unspecified",
        ),
    ];
    for (term, msg) in vague_terms {
        if lower.contains(term) {
            return (true, Some(msg.to_string()));
        }
    }

    let words: Vec<&str> = lower
        .split_whitespace()
        .map(|w| w.trim_matches(|c: char| !c.is_alphanumeric()))
        .filter(|w| !w.is_empty())
        .collect();
    let trimmed_sentence = text.trim().trim_end_matches(['.', '!', '?']);
    if words.len() <= 4
        && words
            .first()
            .is_some_and(|w| matches!(*w, "fix" | "update" | "change" | "handle" | "clean"))
        && words
            .iter()
            .any(|w| matches!(*w, "it" | "this" | "that" | "them" | "bug" | "issue"))
        && !trimmed_sentence.contains('.')
        && !trimmed_sentence.contains('/')
        && !trimmed_sentence.contains('`')
    {
        return (
            true,
            Some(
                "underspecified target: missing file path, symbol, or concrete failure symptom"
                    .into(),
            ),
        );
    }

    (false, None)
}

fn link_dependencies(reqs: &mut [Requirement]) {
    let snapshot: Vec<(ReqId, String, RequirementCategory, Vec<String>)> = reqs
        .iter()
        .map(|r| {
            (
                r.id.clone(),
                r.text.to_ascii_lowercase(),
                r.category,
                extract_artifact_tokens(&r.text),
            )
        })
        .collect();

    for (idx, req) in reqs.iter_mut().enumerate() {
        let lower = req.text.to_ascii_lowercase();
        // Explicit sequential phrasing links to the preceding functional/constraint item.
        if idx > 0
            && (lower.starts_with("then ")
                || lower.contains("after ")
                || lower.contains("once ")
                || lower.contains("depends on "))
        {
            let prev_id = snapshot[idx - 1].0.clone();
            if !req.depends_on.contains(&prev_id) {
                req.depends_on.push(prev_id);
            }
        }

        // Acceptance criteria and verification items depend on earlier functional items sharing artifacts.
        if matches!(
            req.category,
            RequirementCategory::AcceptanceCriterion | RequirementCategory::Delivery
        ) {
            let my_tokens: BTreeSet<String> =
                extract_artifact_tokens(&req.text).into_iter().collect();
            for (other_id, _, other_cat, other_tokens) in &snapshot[..idx] {
                if matches!(
                    other_cat,
                    RequirementCategory::Functional | RequirementCategory::ExpectedBehavior
                ) && (other_tokens.iter().any(|t| my_tokens.contains(t))
                    || req.category == RequirementCategory::Delivery)
                    && !req.depends_on.contains(other_id)
                {
                    req.depends_on.push(other_id.clone());
                }
            }
        }
    }
}

fn detect_conflicts(reqs: &[Requirement]) -> Vec<ConflictItem> {
    let mut conflicts = Vec::new();
    let mut seen_pairs: BTreeSet<(String, String)> = BTreeSet::new();

    for i in 0..reqs.len() {
        for j in (i + 1)..reqs.len() {
            let a = &reqs[i];
            let b = &reqs[j];
            let al = a.text.to_ascii_lowercase();
            let bl = b.text.to_ascii_lowercase();

            // 1. Read-only directive vs mutating implementation directive.
            let a_ro = is_read_only_directive(&al);
            let b_ro = is_read_only_directive(&bl);
            let a_mut = is_mutating_directive(&al);
            let b_mut = is_mutating_directive(&bl);
            if (a_ro && b_mut) || (b_ro && a_mut) {
                record_conflict(
                    &mut conflicts,
                    &mut seen_pairs,
                    &a.id,
                    &b.id,
                    "read-only / no-modification constraint conflicts with file-mutating requirement",
                );
            }

            // 2. Positive vs Prohibition sharing key domain artifact/action tokens.
            let a_neg = a.category == RequirementCategory::Prohibition;
            let b_neg = b.category == RequirementCategory::Prohibition;
            if a_neg != b_neg {
                let (pos, neg) = if b_neg { (a, b) } else { (b, a) };
                let pos_tokens = meaningful_tokens(&pos.text);
                let neg_tokens = meaningful_tokens(&neg.text);
                let overlap: Vec<String> = pos_tokens.intersection(&neg_tokens).cloned().collect();
                if overlap.len() >= 2
                    || (overlap.len() == 1
                        && neg.text.contains('`')
                        && pos.text.contains(&overlap[0]))
                {
                    record_conflict(
                        &mut conflicts,
                        &mut seen_pairs,
                        &a.id,
                        &b.id,
                        &format!(
                            "directive '{}' may conflict with prohibition '{}' (shared target: {})",
                            pos.id,
                            neg.id,
                            overlap.join(", ")
                        ),
                    );
                }
            }

            // 3. Mutually exclusive technology choices (e.g., SQLite vs Postgres, sync vs async-only).
            for (left_opt, right_opt) in [
                ("sqlite", "postgresql"),
                ("sqlite", "postgres"),
                ("sqlite", "mysql"),
                ("synchronous only", "tokio"),
                ("no external dependencies", "add dependency"),
            ] {
                if (al.contains(left_opt) && bl.contains(right_opt))
                    || (bl.contains(left_opt) && al.contains(right_opt))
                {
                    record_conflict(
                        &mut conflicts,
                        &mut seen_pairs,
                        &a.id,
                        &b.id,
                        &format!("mutually incompatible technology directives: '{left_opt}' vs '{right_opt}'"),
                    );
                }
            }
        }
    }

    conflicts
}

fn record_conflict(
    out: &mut Vec<ConflictItem>,
    seen: &mut BTreeSet<(String, String)>,
    left: &ReqId,
    right: &ReqId,
    reason: &str,
) {
    let key = if left.0 <= right.0 {
        (left.0.clone(), right.0.clone())
    } else {
        (right.0.clone(), left.0.clone())
    };
    if seen.insert(key) {
        out.push(ConflictItem {
            left_req: left.clone(),
            right_req: right.clone(),
            reason: reason.to_string(),
        });
    }
}

fn is_read_only_directive(lower: &str) -> bool {
    if contains_any(
        lower,
        &[
            "do not modify any file",
            "do not edit any file",
            "no file edits",
        ],
    ) {
        return true;
    }
    (lower.contains("read-only") || lower.contains("read only"))
        && !contains_any(lower, &["mode safe", "keep ", "preserve "])
}

fn is_mutating_directive(lower: &str) -> bool {
    !is_read_only_directive(lower)
        && contains_any(
            lower,
            &[
                "modify ",
                "edit ",
                "write ",
                "implement ",
                "create ",
                "refactor ",
                "patch ",
                "delete ",
            ],
        )
}

fn meaningful_tokens(text: &str) -> BTreeSet<String> {
    const STOP: &[&str] = &[
        "the",
        "and",
        "for",
        "with",
        "that",
        "this",
        "from",
        "into",
        "must",
        "should",
        "not",
        "only",
        "never",
        "ensure",
        "make",
        "sure",
        "using",
        "file",
        "files",
        "code",
        "system",
        "requirement",
        "requirements",
        "all",
        "any",
        "when",
        "then",
    ];
    let stop: BTreeSet<&str> = STOP.iter().copied().collect();
    text.split(|c: char| !c.is_alphanumeric() && c != '_' && c != '-' && c != '.' && c != '/')
        .map(|s| s.trim_matches('.').to_ascii_lowercase())
        .filter(|s| s.len() >= 3 && !stop.contains(s.as_str()))
        .collect()
}

fn extract_artifact_tokens(text: &str) -> Vec<String> {
    let mut map = BTreeMap::new();
    for raw in text.split_whitespace() {
        let cleaned = raw.trim_matches(|c: char| {
            matches!(
                c,
                '`' | '"' | '\'' | ',' | ';' | '(' | ')' | ':' | '.' | '!'
            )
        });
        if cleaned.contains('/') || cleaned.contains('.') || cleaned.contains('_') {
            map.insert(cleaned.to_ascii_lowercase(), ());
        }
    }
    map.into_keys().collect()
}

fn check_uncovered_spans(segments: &[PromptSegment], reqs: &[Requirement]) -> Vec<SourceSpan> {
    let covered: BTreeSet<(usize, usize)> = reqs
        .iter()
        .map(|r| (r.source_span.start_byte, r.source_span.end_byte))
        .collect();
    segments
        .iter()
        .filter(|s| !s.is_heading)
        .filter(|s| !covered.contains(&(s.span.start_byte, s.span.end_byte)))
        .map(|s| s.span.clone())
        .collect()
}

fn build_title(text: &str, heading: &str) -> String {
    let clean: String = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let truncated = if clean.len() > 72 {
        let mut end = 72;
        while !clean.is_char_boundary(end) {
            end -= 1;
        }
        format!("{}...", &clean[..end])
    } else {
        clean
    };
    if heading.is_empty() {
        truncated
    } else {
        format!("[{}] {}", heading, truncated)
    }
}

fn contains_any(haystack: &str, needles: &[&str]) -> bool {
    needles.iter().any(|n| haystack.contains(n))
}

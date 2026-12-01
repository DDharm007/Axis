//! Security boundary controls, quote-aware shell classification,
//! canonical scope guards, prompt-injection scanning, and secret redaction.

pub mod injection;
pub mod redact;
pub mod scope;
pub mod shell;

pub use injection::{scan_untrusted_text, InjectionAlert, InjectionSeverity};
pub use redact::{redact_secrets, redact_value};
pub use scope::{
    canonical_path_key, canonicalize_path, evaluate_action, is_sensitive_path, target_in_scope,
    ActionKind, NormalizedAction, PolicyDecision, PolicyInput,
};
pub use shell::{
    classify_shell, split_shell_segments_quote_aware, MutationLevel, ShellClassification,
};

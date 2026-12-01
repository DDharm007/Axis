use serde::{Deserialize, Serialize};

/// Trust classification distinguishing authoritative user intent from untrusted workspace content.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TrustLevel {
    /// Original user prompt preserved verbatim.
    AuthoritativeUserPrompt,
    /// Explicit runtime user confirmation / approval.
    ExplicitUserApproval,
    /// Repository source, comments, markdown, manifests (never authoritative instructions).
    UntrustedRepoData,
    /// External command stdout/stderr or tool output.
    UntrustedToolOutput,
}

/// Wrapper preventing untrusted repository or tool text from masquerading as prompt instructions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct UntrustedData<T> {
    pub trust: TrustLevel,
    pub source: String,
    pub data: T,
}

impl<T> UntrustedData<T> {
    pub fn repo_data(source: impl Into<String>, data: T) -> Self {
        Self {
            trust: TrustLevel::UntrustedRepoData,
            source: source.into(),
            data,
        }
    }

    pub fn tool_output(source: impl Into<String>, data: T) -> Self {
        Self {
            trust: TrustLevel::UntrustedToolOutput,
            source: source.into(),
            data,
        }
    }
}

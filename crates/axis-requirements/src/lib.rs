//! Requirement intelligence: verbatim prompt preservation, decomposition,
//! dependency/conflict/ambiguity detection, and zero-drop coverage auditing.

pub mod coverage;
pub mod intelligence;
pub mod parser;

pub use coverage::{build_coverage_report, verify_zero_silent_drops, RequirementStatusView};
pub use intelligence::analyze_prompt_intelligence;
pub use parser::{analyze_prompt, PromptAnalysis};

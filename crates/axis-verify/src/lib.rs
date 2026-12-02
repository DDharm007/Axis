//! Verification gates, workspace snapshot integrity, hash-linked evidence chains,
//! external anchors, freshness invalidation, and multi-agent worktree coordination.

pub mod browser;
pub mod coordinator;
pub mod gate;
pub mod ledger;
pub mod runner;
pub mod snapshot;
pub mod visual_critique;

pub use browser::{verify_browser_application, BrowserVerifyOutcome, BrowserVerifyRequest};
pub use coordinator::{
    acquire_file_lock, check_scope_overlap, create_worktree, delegate_contract, release_run_locks,
    remove_worktree, DelegatedWorkItem,
};
pub use gate::{run_completion_audit, AuditOutcome};
pub use ledger::{append_anchored_evidence, verify_evidence_chain, ChainVerification};
pub use runner::{execute_validator, ValidatorRunRequest};
pub use snapshot::{capture_workspace_snapshot, WorkspaceSnapshot};
pub use visual_critique::{
    evaluate_12_dimension_critique, verify_visual_iteration, VisualCritiqueOutcome,
    VisualCritiqueRequest,
};

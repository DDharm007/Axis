//! AXIS Runtime: SQLite persistence, lifecycle state machine, adaptive planner, and environment diagnostics.

pub mod doctor;
pub mod executor;
pub mod planner;
pub mod recovery;
pub mod repo_cache;
pub mod scheduler;
pub mod state_machine;
pub mod store;

pub use doctor::{run_doctor, DoctorReport};
pub use executor::{ExecutionCoordinator, FocusedTaskBrief, TaskContract};
pub use planner::{select_planning_mode, PlanningDecision, PlanningSignals};
pub use recovery::{
    classify_failure, observe_and_adapt, FailureDiagnosis, RecoveryOutcome, RuntimeObservation,
};
pub use repo_cache::inspect_repository_incremental;
pub use scheduler::{is_execution_verified, node_prerequisites, ready_nodes, refresh_readiness};
pub use state_machine::RuntimeEngine;
pub use store::AxisStore;

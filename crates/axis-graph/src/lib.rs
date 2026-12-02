//! Five-dimension unified graph engine:
//! Requirement, Dependency, Execution, Context, and Verification graphs.

pub mod architecture;
pub mod compiler;
pub mod evolution;
pub mod frontend_intelligence;
pub mod validator;
pub mod visualize;

pub use architecture::synthesize_architecture_and_design;
pub use compiler::{compile_unified_graph, CompileInput};
pub use evolution::{apply_graph_mutation, GraphMutationRequest};
pub use frontend_intelligence::{detect_frontend_category, synthesize_frontend_v2_1};
pub use validator::{
    compute_execution_petgraph, topological_execution_order, validate_graph, GraphValidationReport,
};
pub use visualize::{render_ascii, render_mermaid};

//! Five-dimension unified graph engine:
//! Requirement, Dependency, Execution, Context, and Verification graphs.

pub mod architecture;
pub mod compiler;
pub mod evolution;
pub mod validator;
pub mod visualize;

pub use architecture::synthesize_architecture_and_design;
pub use compiler::{compile_unified_graph, CompileInput};
pub use evolution::{apply_graph_mutation, GraphMutationRequest};
pub use validator::{
    compute_execution_petgraph, topological_execution_order, validate_graph, GraphValidationReport,
};
pub use visualize::{render_ascii, render_mermaid};

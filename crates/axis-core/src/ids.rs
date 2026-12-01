use serde::{Deserialize, Serialize};
use std::fmt;
use uuid::Uuid;

macro_rules! define_id {
    ($name:ident, $prefix:expr) => {
        #[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
        #[serde(transparent)]
        pub struct $name(pub String);

        impl $name {
            pub fn new(raw: impl Into<String>) -> Self {
                Self(raw.into())
            }

            pub fn generate() -> Self {
                let compact = Uuid::new_v4().simple().to_string();
                Self(format!("{}-{}", $prefix, &compact[..12]))
            }

            pub fn as_str(&self) -> &str {
                &self.0
            }
        }

        impl fmt::Display for $name {
            fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
                f.write_str(&self.0)
            }
        }

        impl From<&str> for $name {
            fn from(value: &str) -> Self {
                Self(value.to_string())
            }
        }

        impl From<String> for $name {
            fn from(value: String) -> Self {
                Self(value)
            }
        }
    };
}

define_id!(RunId, "RUN");
define_id!(ReqId, "REQ");
define_id!(NodeId, "NODE");
define_id!(ContextId, "CTX");
define_id!(VerifId, "VERIF");
define_id!(EvidenceId, "EVID");
define_id!(CheckpointId, "CHK");
define_id!(AgentId, "AGENT");

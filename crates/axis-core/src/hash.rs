use serde::Serialize;
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};

/// Compute lowercase hex SHA-256 of arbitrary bytes.
pub fn sha256_bytes(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hex_encode(&hasher.finalize())
}

/// Compute lowercase hex SHA-256 of a UTF-8 string.
pub fn sha256_str(input: &str) -> String {
    sha256_bytes(input.as_bytes())
}

/// Recursively sort JSON object keys so canonical hashing is deterministic across serialization order.
pub fn to_canonical_value(value: Value) -> Value {
    match value {
        Value::Object(map) => {
            let mut entries: Vec<(String, Value)> = map.into_iter().collect();
            entries.sort_by(|a, b| a.0.cmp(&b.0));
            let mut sorted = Map::new();
            for (k, v) in entries {
                sorted.insert(k, to_canonical_value(v));
            }
            Value::Object(sorted)
        }
        Value::Array(arr) => Value::Array(arr.into_iter().map(to_canonical_value).collect()),
        other => other,
    }
}

/// Serialize a value to compact canonical JSON and return its lowercase SHA-256 hex digest.
pub fn sha256_canonical<T: Serialize>(value: &T) -> crate::Result<String> {
    let val = serde_json::to_value(value)?;
    let canonical = to_canonical_value(val);
    let compact = serde_json::to_string(&canonical)?;
    Ok(sha256_str(&compact))
}

/// Compute a 16-character deterministic fingerprint prefix from any serializable value.
pub fn short_fingerprint<T: Serialize>(value: &T) -> crate::Result<String> {
    let full = sha256_canonical(value)?;
    Ok(full[..16].to_string())
}

fn hex_encode(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        out.push(HEX[(b >> 4) as usize] as char);
        out.push(HEX[(b & 0x0f) as usize] as char);
    }
    out
}

# Security Policy

## Supported Versions

Security fixes apply to the active release branch:

| Version | Supported |
| ------- | --------- |
| `0.1.x` | Yes       |

## Reporting a Vulnerability

Do **not** open public GitHub issues for sensitive security vulnerabilities (policy bypasses, workspace escape bugs, evidence tampering vectors, or secret-redaction leaks).

Instead, report vulnerabilities confidentially using GitHub Security Advisories at:

`https://github.com/DDharm007/Axis/security/advisories`

Please include:
- Affected AXIS version and operating system
- Minimal reproduction input (e.g., shell command string, file path, or hook payload)
- Observed vs. expected security decision (`allow`, `force_ask`, or `deny`)

## Threat Boundaries & Guarantees

For full details of AXIS's trust boundaries, host enforcement limitations, and fail-closed invariants, see [SECURITY_MODEL.md](docs/SECURITY_MODEL.md).

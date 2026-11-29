# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.2.x` | Supported |
| `< 1.2.0` | Unsupported |

## Reporting a Vulnerability

Please report suspected security vulnerabilities **privately**. Do **not** open a public GitHub issue for an unpatched vulnerability.

1. **GitHub Private Vulnerability Reporting (Preferred):** Submit a private advisory via [GitHub Security Advisories](https://github.com/moxno/ztds-mcp/security/advisories/new).
2. **Private Email:** Send details (reproduction steps, affected version, and impact assessment) to `ilya@ztds.ai` with subject prefix `[SECURITY ztds-mcp]`.

### Response & Remediation Timeline

- **Acknowledgment:** Within 72 hours of receipt.
- **Triage & Initial Assessment:** Within 14 days.
- **Remediation Target:** Within 60 days for medium, high, and critical vulnerabilities, followed by coordinated disclosure and advisory publication with reporter credit (unless anonymity is requested).

## Security Scope

`ztds-mcp` is a local-only Model Context Protocol (MCP) server implementing Zero-Trust Data Sanitization (ZTDS RFC v1.0):
- Zero network egress during prompt sanitization and restoration.
- Ephemeral in-RAM session surrogate mapping with explicit zeroization (`ztds_reset_session`).
- Bounded payload execution (ReDoS protection and input length limits).
- Strict JSON-RPC 2.0 stdio boundary validation without runtime third-party dependencies.

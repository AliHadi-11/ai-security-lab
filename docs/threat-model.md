# Threat model

| Boundary | Risk illustrated | Control | Remaining limitation |
|---|---|---|---|
| Mock chatbot | Untrusted content is treated as authority | Separate role and resource policy; deny untrusted restricted requests | Not an actual language model or comprehensive injection evaluation |
| Model file | Risky file format, malformed header, integrity mismatch | Bound file size, SHA-256, limited header/range validation, no deserialization | No model provenance service, malware scan, semantic tensor validation or runtime testing |
| Mock agent | Action exceeds permitted capability; approval reused | Explicit capability allowlist, one pending action, request identifier, decision log | Simulated browser state only; real enforcement and audit must be server-side |

Use only synthetic or authorized local files; outputs never establish that an artifact is safe. Treat unknown files as untrusted.

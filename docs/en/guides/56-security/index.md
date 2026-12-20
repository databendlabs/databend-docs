---
title: Security
---

Enforce least-privilege access, dynamic PII masking, row-level visibility, IP allowlists, password complexity, UDF outbound egress boundaries, and SQL audit trails across human users and AI agents.

| Guide | Purpose |
|-------|---------|
| [**Access Control (RBAC)**](./access-control/index.md) | Manage privileges, role hierarchies, secondary roles, and object ownership |
| [**Masking Policy**](./02-masking-policy.md) | Redact sensitive columns dynamically at query time (inherited automatically across table clones) |
| [**Row Access Policy**](./03-row-access-policy.md) | Filter visible rows per role or tenant across SQL and vector/RAG queries |
| [**Network Policy**](./04-network-policy.md) | Restrict client connections by IPv4 CIDR allowlists and blocklists |
| [**Password Policy**](./05-password-policy.md) | Enforce password length, character complexity, rotation, and failed-login lockout |
| [**External Access Integrations**](./06-external-access-integration.md) | Govern outbound host/port egress for sandboxed Python UDFs and remote Arrow Flight UDFs |
| [**Audit Trail**](./07-audit-trail.md) | Inspect executed queries, column access (`access_history`), login events, and operator profiles (`profile_history`) |

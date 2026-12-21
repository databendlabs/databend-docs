---
title: AI Agents
---

Connect AI agents to Databend to query fresh data, run non-destructive experiments, diagnose workloads, manage Cloud resources, and build hybrid search or RAG pipelines.

## Choose Your Integration

| Integration | Scope | Best For |
|-------------|-------|----------|
| [**Agent Skills**](./01-agent-skills.md) | Databend Cloud | One-prompt setup (`databend-cloud` skill) for SQL, query diagnostics, log analysis, and warehouse management |
| [**MCP Integration**](./02-mcp-integration.md) | Cloud & Self-Hosted | Connect Claude Code, Cursor, Codex, Gemini CLI, or VS Code via hosted OAuth MCP or local `mcp-databend` with session sandbox safety |
| [**Cloud API for Agents**](./03-cloud-api/index.md) | Databend Cloud | Programmatic REST endpoints for queries, warehouses, tasks, data integration, metrics, and billing |
| [**External AI Functions**](./05-external-functions.md) | Cloud & Self-Hosted | Call custom Python/ML models and GPU inference servers from SQL over Arrow Flight |
| [**AI Document Pipeline**](./06-document-pipeline.md) | Cloud & Self-Hosted | Turn PDFs and images in object storage into searchable text and vector embeddings with `COPY INTO` + `Stream` + `Task` |

## Agent Safety, Isolation & Audit Primitives

Databend builds isolation, least-privilege guardrails, and full traceability directly into the SQL engine so agents can operate on production data safely:

| Primitive | Engine Capabilities | Guide / Reference |
|-----------|---------------------|-------------------|
| **Zero-Copy Sandboxes & Recovery** | Fork billion-row tables in `<1s` without copying files (`CLONE`), verify mutations, promote atomically (`SWAP WITH`), or restore any point in time (`AT` / `FLASHBACK` / `UNDROP`) | [Zero-Copy Clone](/guides/data-management/zero-copy-clone) · [Time Travel](/guides/data-management/time-travel) |
| **PII & Row-Level Guardrails** | Dynamic column masking and row access policies stay enforced on every query—and are automatically inherited by cloned tables | [Masking Policy](/guides/security/masking-policy) · [Row Access Policy](/guides/security/row-access-policy) |
| **Least-Privilege & Egress Control** | Scoped role privileges (`RBAC`), IP allowlists (`NETWORK POLICY`), and SQL-governed outbound host/port rules for Python & remote UDFs | [Access Control](/guides/security/access-control) · [Network Policy](/guides/security/network-policy) · [External Access](/guides/security/external-access-integration) |
| **End-to-End Audit & Lineage** | Inspect every agent query, accessed/modified column (`access_history`), operator profile (`profile_history`), and object/column lineage (`GET_LINEAGE`) | [Audit Trail](/guides/security/audit-trail) · [Data Lineage](/guides/data-management/data-lineage) |
| **Console Assistant & `llms.txt`** | Built-in [**Cloud Agent**](/guides/cloud/cloud-agent) in the Cloud console and machine-readable documentation context at **`/llms.txt`** | [Cloud Agent](/guides/cloud/cloud-agent) · [`llms.txt`](https://docs.databend.com/llms.txt) |

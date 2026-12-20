---
title: Cloud API for Agents
sidebar_label: Cloud API
description: Call Databend Cloud SQL and console APIs programmatically with an account API token.
---

import DetailsWrap from '@site/src/components/DetailsWrap';

Use an account API token to run SQL, inspect query history and warehouses, browse catalog metadata, manage data integration pipelines, check billing, and work with support tickets (**Databend Cloud only**).

## Authentication & Base URLs {/* #authentication */}

| Item | Value / Header | Notes |
|------|----------------|-------|
| **Base URL** | `https://api.databend.com` (Global) · `https://api.databend.cn` (China) | Use HTTPS on all requests |
| **API Token** | `X-DATABENDCLOUD-TOKEN: <token>` | Required. Create under **Account API Tokens → Access Tokens** |
| **Organization ID** | `X-DATABENDCLOUD-ORG: <orgSlug>` | Required for `/v1/query`; optional elsewhere (must match path/body `orgSlug`, see **Admin → Organization Profile** or `GET /api/v1/my/orgs`) |
| **Warehouse** | `X-DATABENDCLOUD-WAREHOUSE: <name>` | Used by `/v1/query` only (default: `default`) |

- Do **not** send an `Authorization` header or cookies alongside `X-DATABENDCLOUD-TOKEN` (dual credentials are rejected).
- Tokens inherit your current organization role and enforce your token IP allowlist across all endpoints.
- Responses mask structured secret fields as `******` (raw SQL text in query history or tasks is **not** masked). Unlisted console endpoints return HTTP `403`.

```bash
curl -s -X POST 'https://api.databend.com/api/v2/data-integration/datasources' \
  -H 'X-DATABENDCLOUD-TOKEN: <api-token>' \
  -H 'Content-Type: application/json' \
  -d '{"orgSlug":"<org-id>","page":1,"perPage":20}'
```

## Request Conventions & Errors {/* #request-conventions */}

| Style | Prefix & Method | `orgSlug` Location | JSON & Pagination Rules |
|-------|-----------------|--------------------|-------------------------|
| **v1** | `/v1/query*` or `/api/v1/...` (`GET` / `POST`) | Path `{orgSlug}` (or header on `/v1/query`) | RFC 3339 timestamps; query history uses cursor paging (`size`, `cursors`); SQL task runs use `nextPageToken`. |
| **v2** | `/api/v2/...` (always `POST`) | Required `"orgSlug"` in JSON body | `lowerCamelCase` fields; 64-bit integers returned as strings; zero-valued fields omitted; unknown fields return `400`; page lists use `page` (1-based) & `perPage` (≤ 100); run lists use `nextPageToken`. |

| HTTP Status | Meaning & Retry Guidance |
|-------------|--------------------------|
| `200` | Success (`"success": true`, payload usually in `data`). |
| `400` / `404` | Invalid/unknown parameter (`[CLIENT-5001]`) or missing resource. Fix request; do not retry. |
| `401` / `403` | Invalid/revoked token, IP blocked by allowlist, insufficient role, or endpoint closed to API tokens. |
| `429` / `503` / `504` | Rate limit, unavailable dependency, or timeout. Retry with exponential backoff. |
| `500` | Server error or v2 business conflict (for example `[SERVER-6000] ... exists`). Inspect `message` before retrying. |

---

## 1. Query API (Run SQL) {/* #query-api */}

| Method | Path | Access | Purpose |
|--------|------|--------|---------|
| `POST` | `/v1/query` | Member (`Write`) | Submit SQL (`{"sql": "...", "session": {"database": "default", "role": "...", "settings": {}}, "pagination": {"wait_time_secs": 10, "max_rows_per_page": 1000}, "params": ..., "query_id": "..."}`) |
| `GET` | `/v1/query/{queryId}` | Member (`Read`) | Poll query status |
| `GET` | `/v1/query/{queryId}/page/{pageNum}` | Member (`Read`) | Fetch a result page |
| `GET` | `/v1/query/{queryId}/final` | Member (`Read`) | Release server-side result resources |
| `POST` | `/v1/query/{queryId}/kill` | Member (`Write`) | Cancel a running query |

- **Multi-cluster routing**: Every response returns `X-DATABEND-ROUTE-HINT`. Send that latest header value back on all follow-up `status`, `page`, `final`, and `kill` requests for the same query.
- **Shell quoting tip**: Pass complex SQL via `curl --data-binary @- <<'EOF'` so semicolons and quotes are preserved.
- **Warehouse DDL**: To create, resize, suspend, or resume warehouses, run warehouse SQL via `POST /v1/query` with `account_admin`.

```bash
curl -s -X POST 'https://api.databend.com/v1/query' \
  -H 'X-DATABENDCLOUD-TOKEN: <api-token>' \
  -H 'X-DATABENDCLOUD-ORG: <org-id>' \
  -H 'X-DATABENDCLOUD-WAREHOUSE: default' \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"sql":"SELECT version();"}
EOF
```

---

## 2. Console, Catalog, Task Flows & Billing {/* #console-endpoints */}

| Area | Method | Path | Access | Notes |
|------|--------|------|--------|-------|
| **Query Results** | `GET` | `/api/v1/query/orgs/{orgSlug}/worksheet-query-results/{queryId}` | Member | Read cached worksheet result |
| | `GET` | `/api/v1/orgs/{orgSlug}/query/{queryId}/download` | Export | Export result as CSV (`/download-excel` for `.xlsx`) |
| **Query History** | `POST` | `/api/v1/query/orgs/{orgSlug}/query-history/query` | Member | Search history (`/count` for total; cursor pagination) |
| | `GET` | `/api/v1/query/orgs/{orgSlug}/query-history/{queryId}/detail` | Member | Query metadata (`/profile` for execution operator DAG; `/sql-users` to list users) |
| **Warehouses** | `GET` | `/api/v1/orgs/{orgSlug}/tenant/warehouses` | Member | Filter with `?warehouseName=&state=Running` (`/{name}`, `/{name}/processes`, `/warehouse-history/{name}`) |
| | `GET` | `/api/v1/orgs/{orgSlug}/warehouse-sizes` | Member | Available warehouse sizes |
| **Org & Metrics** | `GET` | `/api/v1/orgs/{orgSlug}/tenant` | Member | Tenant metadata (`GET .../tenant/metrics/{queryType}` for time-series metrics) |
| **Catalog** | `GET` | `/api/v1/orgs/{orgSlug}/tenant/databases` | Member | Honors SQL role privileges (`/{db}/tables[/{tbl}[/fields\|/config]]`, `/{db}/streams`, `/tenant/database-objects`) |
| **SQL Tasks** | `GET` | `/api/v1/orgs/{orgSlug}/tenant/tasks/{taskName}` | Member | Task definition (`POST .../tenant/tasks-runs/query` for run history) |
| **Task Flows (`v2`)** | `POST` | `/api/v2/taskflow` | Member | Read-only DAG inspection (`/names`, `/dag`, `/{id}/info`, `/versions[/{id}[/{ver}]]`, `/histories[/{id}]`) |
| **Account & Org** | `GET` | `/api/v1/account/info` | Self | Current user (`/api/v1/my/orgs`; `GET /api/v1/orgs/{orgSlug}[/members]`) |
| **Billing** | `GET` | `/api/v1/billing/orgs/{orgSlug}/billing-histories` | Member | Monthly bills (`/{id}`, `/{id}/details-v2`, `GET /api/v1/orgs/{orgSlug}/daily-usages`) |
| **Support Tickets** | `GET` / `POST` | `/api/v1/orgs/{orgSlug}/tickets` | Member / Creator | `GET /api/v1/tickets/category-options`; `POST .../tickets/query`; `GET`/`POST .../{ticketId}[/comments\|/{status}]` |

---

## 3. Data Integration API (`v2`: Data Sources & Sync Tasks) {/* #data-integration */}

All `v2` endpoints use `POST` with `{"orgSlug": "<org-id>", ...}` in the JSON body.

| Area | Path | Type / Access | Purpose |
|------|------|---------------|---------|
| **Data Sources** | `/api/v2/data-integration/datasources` | Read · Member | List sources (supports `name`, `creator`, `sort`, `direction`, `page`, `perPage`) |
| | `/api/v2/data-integration/datasource/{datasourceId}/info` | Read · Member | Get one data source (`******` masks secrets) |
| | `/api/v2/data-integration/datasource/test` | Probe · Member | Test connectivity before saving |
| | `/api/v2/data-integration/datasource/create` | Write · Member | Create source (`/{datasourceId}/update` to update; `/datasource/delete` to delete) |
| | `/api/v2/data-integration/datasource/{datasourceId}/{mysql\|postgres}/tables` | Probe · Member | Discover source tables (`/{mysql\|tidb}/preview-objects` to preview `tableRules`) |
| | `/api/v2/data-integration/{aws-sqs-s3\|tidb}/setup-info` | Read · Member | IAM role ARN / external ID setup info |
| **Sync Tasks** | `/api/v2/data-integration/tasks` | Read · Member | List tasks (filters: `name`, `taskStatus`, `lastRunStatus`, `warehouse`, `creator`, `datasourceName`) |
| | `/api/v2/data-integration/task/{taskId}/info` | Read · Member | Read task config and `lastRunData` progress |
| | `/api/v2/data-integration/service/preview` | Probe · Member | Preview source data (`/runtime-units` for runtime sizing) |
| | `/api/v2/data-integration/task/create` | Write · Member | Create sync task (`/{taskId}/update` requires Creator or Admin) |
| | `/api/v2/data-integration/task/operate` | Write · Creator/Admin | Start (`1`), Stop (`2`), Drop (`3`), Resume (`4`), or Cancel (`5`) |
| | `/api/v2/data-integration/task/runs` | Read · Member | List runs (`/runs/{executeId}` for details; `/mysql/snapshot/tables` or `/tidb/full-sync/tables`) |
| | `/api/v2/data-integration/task/{taskId}/metrics` | Read · Member | Task sync metrics (or `GET /api/v1/orgs/{orgSlug}/tenant/metrics/{MySQLSync\|TiDBSync}`) |

<DetailsWrap>

<details>
<summary>Service IDs, Sync Modes, Table Rules & End-to-End MySQL CDC Flow</summary>

- **`serviceId` & credential field**: `1` = `awsCredentials` (`accessKey`, `secretKey`) · `2` = `mysqlCredentials` (`host`, `port`, `username`, `password`, `database`, `sslMode`, `serverId`) · `3` = `postgresCredentials` (`host`, `port`, `username`, `password`, `database`, `schema`, `slotName`, `publication`) · `4` = `feiShuBot` (`url`, `warehouse`) · `5` = `awsSqsS3` (`roleARN`, `queueURL`, `bucket`, `prefix`, `suffix`) · `6` = `tidbCredentials` (`storageProvider`, `s3Bucket`, `s3Region`, `roleARN` or keys, `sqsQueueURL`) · `7` = `kafkaConsumer` (`brokers`, `authentication`, `saslPlain`, `tlsEncryption`) · `8` = `mnsOss`.
- **`syncMode`** (MySQL / PostgreSQL / TiDB): `1` = Snapshot only (`continuousIngestion: 0`) · `2` = CDC only (`1`) · `3` = Snapshot then CDC (`1`).
- **`operate` codes**: `1` = Start · `2` = Stop · `3` = Drop (must be stopped first) · `4` = Resume · `5` = Cancel.
- **`tableRules` (TiCDC filter syntax)**: Rules like `app.orders`, `shard_*.*`, `~^shard_\d+$.~^t`, `!*.tmp_*` are evaluated last-to-first (up to 50 rules). Preview with `/{mysql|tidb}/preview-objects` before creating a task.
- **Typical Agent MySQL CDC Workflow**: (1) `datasource/test` (`serviceId: 2`) → (2) `datasource/create` (confirm first) → (3) `mysql/tables` or `mysql/preview-objects` → (4) `GET .../tenant/warehouses` → (5) `task/create` (`syncMode: 3`, confirm first) → (6) `task/operate` (`operate: 1`, confirm first) → (7) poll `task/{id}/info` (`lastRunData.mysqlLastRun`) & `metrics/MySQLSync` → (8) inspect `task/runs/{executeId}` on errors → (9) verify row counts via `POST /v1/query`.

</details>

</DetailsWrap>

---

## Security, Restrictions & Changelog {/* #security */}

- **Use least-privilege agent accounts**: Bind an IP allowlist to every token, grant only required SQL roles, and ask for user confirmation before `Write`, `Probe`, or ticket-creation calls.
- **Protect model context**: `******` masks structured credential fields, but query results, SQL text, member emails (`/members`), and ticket text can enter LLM prompts. Revoke compromised tokens immediately in the console.

<DetailsWrap>

<details>
<summary>Endpoints API Tokens Cannot Call</summary>

For security and billing isolation, account API tokens always receive HTTP `403` on:
- **Account & Credentials**: Sign-in, password/profile edits, OAuth grants, API token creation/renewal, SQL password resets.
- **Privilege & Billing Mutations**: Member invites, role changes, payment methods, coupons, spend limits, marketplace actions.
- **Closed Console Actions**: Audit log search, ticket file attachments, Cloud Agent chat/model calls, Task Flow mutations, and console warehouse mutations (use SQL via `/v1/query` instead).

</details>

<details>
<summary>API Changelog</summary>

### 2026-12-09 {/* #2026-12-09 */}
- **Changed**: `GET /api/v1/my/org-membership-requests` (List My Pending Invitations) is no longer part of the Cloud API for Agents; view and respond to invitations in the Cloud console.
- **Changed**: Driver session endpoints (`/v1/session/login`, `/v1/session/heartbeat`, `/v1/session/logout`) are no longer part of the Query API for Agents; run SQL via `POST /v1/query` and its `status`, `page`, `final`, and `kill` requests.

### 2026-11-19 {/* #2026-11-19 */}
- **Added**: `POST /api/v2/data-integration/datasources` now accepts optional `name`, `creator`, `sort`, and `direction` filters.
- **Added**: `POST /api/v2/data-integration/tasks` now accepts optional `name`, `taskStatus`, `lastRunStatus`, `warehouse`, `creator`, `datasourceName`, `sort`, and `direction`.

### 2026-11-12 {/* #2026-11-12 */}
- **Added**: Initial release opening 79 endpoints across 14 categories to account API tokens (`X-DATABENDCLOUD-TOKEN`).

</details>

</DetailsWrap>

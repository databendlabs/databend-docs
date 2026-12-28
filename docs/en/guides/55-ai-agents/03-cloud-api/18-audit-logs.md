---
title: Organization Audit Logs
sidebar_label: Audit Logs
description: Query organization audit logs and action filters as an organization admin with an account API token.
---

Both Read endpoints require active `account_admin` membership in the organization in the path. A body cannot override this scope. Account API tokens cannot call `/api/v1/admin/` endpoints.

See the [Overview](./index.md) for authentication. Send `X-DATABENDCLOUD-TOKEN` and, for JSON bodies, `Content-Type: application/json`. If present, `X-DATABENDCLOUD-ORG` must match `orgSlug`.

## Endpoints

- `GET /api/v1/orgs/{orgSlug}/audit-logs/options/action`: no body. `data` is an array of objects with `index` and `value`. Filter by `value`, not the index.
- `POST /api/v1/orgs/{orgSlug}/audit-logs/query`: send `{}` or optional filters. Integers `page` and `perPage` default to 1 and 50. Exact filters: `accountID` (integer), `accountEmail`, `ip`, `subject`, and `action` (strings). Dates `createdAtStart` and `createdAtEnd` use `YYYY-MM-DD` in UTC, from 00:00:00 through 23:59:59.

```json
{"page":1,"perPage":50,"subject":"warehouse","action":"create","createdAtStart":"2026-12-01","createdAtEnd":"2026-12-07"}
```

`data` includes `total`, `page`, `perPage`, and `list` in descending ID order. Each row contains `id`, `orgId`, `orgName`, `orgAvatar`, `tenantId`, `accountId`, `accountName`, `accountAvatar`, `accountEmail`, `ip`, `subject`, `action`, `args`, and `createdAt`. Account API tokens receive the string `"{}"` in `args` instead of the original operation parameters.

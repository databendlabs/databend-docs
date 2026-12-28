---
title: Alert Subscriptions and Audit Logs
sidebar_label: Alerts and Audit Logs
description: Manage alert subscriptions, test notifications, and read delivery history and organization audit logs with an account API token.
---

See the [Overview](./index.md) for authentication. Send `X-DATABENDCLOUD-TOKEN` and, for JSON bodies, `Content-Type: application/json`. If present, `X-DATABENDCLOUD-ORG` must match `orgSlug`.

## Alerts

An active organization member can call the following eight POST endpoints. Every body requires `orgSlug` (string). Replace `{subscriptionId}` in the path with a positive int32 subscription ID in this organization. Do not repeat it in the body. Successful responses include `success: true`.

| Path | Type | Body besides orgSlug | Response data |
|---|---|---|---|
| `/api/v2/alerts/presets` | Read | None | `alerts` (allowed names), `template` (default template) |
| `/api/v2/alerts/subscriptions` | Read | `page`, `perPage` | Subscription page |
| `/api/v2/alerts/subscription/create` | Write | Full subscription | `id`, `name` |
| `/api/v2/alerts/subscription/{subscriptionId}/info` | Read | None | One subscription |
| `/api/v2/alerts/subscription/{subscriptionId}/update` | Write | Full replacement | `id`, `name` |
| `/api/v2/alerts/subscription/{subscriptionId}/delete` | Write | None | `success` only |
| `/api/v2/alerts/subscription/test` | Write | Full subscription, no ID | `success` only; sends real notifications |
| `/api/v2/alerts/delivery-histories` | Read | `page`, `perPage` | Delivery history page |

Start with `{"orgSlug":"acme"}` for presets. After creation, use the returned ID in the path, for example `/api/v2/alerts/subscription/12/info`. Send only `orgSlug` for details and deletion. Both lists accept `{"orgSlug":"acme","page":1,"perPage":20}`. The optional int32 fields `page` and `perPage` default to 1 and 20 for omitted or nonpositive values. Set them explicitly because responses echo the request values. Lists sort by descending ID.

### Subscription

Create, update and test use these fields:

| Field | Type | Required | Description |
|---|---|---|---|
| `orgSlug` | string | Yes | Organization ID. |
| `name` | string | Yes | Nonempty after trimming, at most 256 bytes. Create and update require a name unique within the organization. |
| `alerts` | string[] | Yes | At least one preset after trimming and removing blanks and duplicates. `["All"]` covers all public presets. Do not combine it with a specific name. |
| `templateMode` | int32 | No | `1` default, `2` custom. Omission selects 1 for create and test and retains the current mode for update. |
| `template` | string | Conditional | Optional in mode 1. Mode 2 requires a nonempty, valid Go `text/template`, even when updating without changing the custom mode. |
| `channels` | object[] | Yes | At least one channel. Each `kind` may appear only once. Updates replace all channels and targets. |
| `channels[].kind` | string | Yes | `email` or `feishuBot`, case-sensitive. |
| `channels[].targets` | object[] | Yes | At least one recipient per channel. |
| `targets[].accountId` | uint64 | Email only | Required [organization member](./09-organization.md) account ID. Do not send an email address or `datasourceId`. |
| `targets[].datasourceId` | uint64 | Feishu only | Required [Feishu bot data source](./13-data-sources.md) ID in this organization. Do not send a webhook URL or `accountId`. |

Use decimal strings for 64-bit IDs. Replace the example organization and IDs before using this configuration for create, update, or test:

```json
{
  "orgSlug": "acme",
  "name": "ops-alerts",
  "alerts": ["TaskExecutionFailed", "WarehouseQueuedQueriesHigh"],
  "templateMode": 2,
  "template": "{{range .Alerts}}{{index .Labels \"alertname\"}}: {{.Status}} — {{index .Annotations \"summary\"}}{{end}}",
  "channels": [
    {"kind": "email", "targets": [{"accountId": "7"}, {"accountId": "8"}]},
    {"kind": "feishuBot", "targets": [{"datasourceId": "42"}]}
  ]
}
```

Current names include `TooManyTaskErrors` (frequent errors), `WarehouseQueuedQueriesHigh` (high queue depth), and `TaskExecutionFailed` (scheduled task failure). Use `presets` for the current list. The Alertmanager template context includes `.Alerts`, `.GroupLabels`, `.CommonLabels`, and `.CommonAnnotations`. Each alert exposes `.Labels`, `.Annotations`, `.Status`, and `.StartsAt`. Output is Markdown, converted to HTML for email.

**Test sends real notifications** using the first specific alert name or the first public preset for `All`. It requires no saved subscription and writes neither subscriptions nor delivery history. Each server replica allows a burst of three tests per token and replenishes one request every ten seconds. Exceeding this limit returns 429. Check for partial delivery before retrying a failure.

### Responses

- Pages include `data.total`, `page`, `perPage`, and `list`. Create and update example: `{"success":true,"data":{"id":12,"name":"ops-alerts"}}`.
- Subscription: `id`, `orgId`, `name`, `alerts`, `templateMode`, `template`, `channels`, `createdAccountId`, `createdAccountName`, `createdAccountEmail`, `updatedAccountId`, `updatedAccountName`, `updatedAccountEmail`, `createdAt`, `updatedAt`, `deletedAt`. Editor and timestamp fields may be absent or null. Target fields `accountName`, `accountEmail`, and `datasourceName` are for display. Send only IDs when writing.
- Delivery: `id`, `alert`, `subscriptionName`, `createdAt`, `payload` (notification text), `summary` (counts `total`, `success`, `fail`), and `results`. Each result has `kind`, `targets`, `success` (boolean), and `error`. Targets use the same fields as subscription targets. Timestamps use RFC 3339. Restrict access to notification text because it may contain business data.

## Audit Logs

Both Read endpoints require active `account_admin` membership in the organization in the path. A body cannot override this scope. Account API tokens cannot call `/api/v1/admin/` endpoints.

- `GET /api/v1/orgs/{orgSlug}/audit-logs/options/action`: no body. `data` is an array of objects with `index` and `value`. Filter by `value`, not the index.
- `POST /api/v1/orgs/{orgSlug}/audit-logs/query`: send `{}` or optional filters. Integers `page` and `perPage` default to 1 and 50. Exact filters: `accountID` (integer), `accountEmail`, `ip`, `subject`, and `action` (strings). Dates `createdAtStart` and `createdAtEnd` use `YYYY-MM-DD` in UTC, from 00:00:00 through 23:59:59.

```json
{"page":1,"perPage":50,"subject":"warehouse","action":"create","createdAtStart":"2026-12-01","createdAtEnd":"2026-12-07"}
```

`data` includes `total`, `page`, `perPage`, and `list` in descending ID order. Each row contains `id`, `orgId`, `orgName`, `orgAvatar`, `tenantId`, `accountId`, `accountName`, `accountAvatar`, `accountEmail`, `ip`, `subject`, `action`, `args`, and `createdAt`. Account API tokens receive the string `"{}"` in `args` instead of the original operation parameters.

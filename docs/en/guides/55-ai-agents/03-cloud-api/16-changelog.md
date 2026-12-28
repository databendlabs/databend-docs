---
title: Changelog
sidebar_label: Changelog
sidebar_position: 9999
description: Changes to the Databend Cloud API for Agents, newest first.
---

This page lists the changes to the endpoints in this section. The newest changes are at the top. Read this page when you update an agent, a skill, or a script that calls these endpoints.

Each entry has a date. An entry can have these parts:

| Part | Meaning |
|---|---|
| Added | New endpoints or new optional fields. Existing calls continue to work. |
| Changed | Changes to behavior, fields, or limits. |
| Deprecated | The endpoint or field continues to work, but it will be removed. The entry tells you what to use instead. |
| Removed | The endpoint or field is not available. |

A change that can cause existing calls to fail has the mark **Breaking**. The entry gives the steps to migrate.

## 2026-12-28

- [Alerts](./17-alerts.md): Manage subscriptions, test notifications, and read delivery history.
- [Audit Logs](./18-audit-logs.md): Query organization audit logs and action options. Requires active `account_admin` membership in the organization.

## 2026-12-09

### Changed

- The [Account](./08-account.md) page no longer documents List My Pending Invitations (`GET /api/v1/my/org-membership-requests`), and the [Endpoint Index](./index.md#endpoint-index) no longer lists it. The endpoint is no longer part of this API; do not rely on it in agents, skills, or scripts. To view and answer invitations, use the Cloud console.
- The [Query API](./01-query-api.md) page no longer documents the session endpoints (`/v1/session/login`, `/v1/session/heartbeat`, `/v1/session/logout`). They are for SQL drivers such as BendSQL that keep one session across several queries. To run SQL, use `POST /v1/query` and its status, page, final, and kill requests, which are unchanged.

## 2026-11-19

### Added

- [List Data Sources](./13-data-sources.md#list-data-sources) accepts `name`, `creator`, `sort`, and `direction`.
- [List Data Integration Tasks](./14-data-integration-tasks.md#list-tasks) accepts `name`, `taskStatus`, `lastRunStatus`, `warehouse`, `creator`, and `datasourceName`, plus `sort` and `direction` for creation-time ordering.

All new fields are optional. Filters and sorting apply before pagination; paths and authentication requirements are unchanged.

## 2026-11-12

First release. An API token can call 79 endpoints in 14 categories:

| Category | Endpoints |
|---|---|
| [Query API](./01-query-api.md) | 5 |
| [Query results](./02-query-results.md) | 3 |
| [Query history](./03-query-history.md) | 5 |
| [Warehouses](./04-warehouses.md) | 5 |
| [Organization and metrics](./05-organization-and-metrics.md) | 2 |
| [Catalog](./06-catalog.md) | 7 |
| [SQL tasks](./07-sql-tasks.md) | 2 |
| [Account](./08-account.md) | 3 |
| [Organization](./09-organization.md) | 2 |
| [Billing](./10-billing.md) | 4 |
| [Support tickets](./11-support-tickets.md) | 7 |
| [Task flows](./12-task-flows.md) | 9 |
| [Data sources](./13-data-sources.md) | 12 |
| [Data integration tasks](./14-data-integration-tasks.md) | 13 |

The [Endpoint Index](./index.md#endpoint-index) lists each endpoint with its method, path, type, and access level.

These conventions apply to all endpoints. This page will record each change to them:

- Send the token in the `X-DATABENDCLOUD-TOKEN` header. The server rejects a request that also has an `Authorization` header or cookies. Refer to [Authentication](./index.md#authentication).
- There are two request styles. v1 endpoints have the organization ID in the path. v2 endpoints use `POST` and have `orgSlug` in the JSON body. Refer to [Request Conventions](./index.md#request-conventions).
- The token IP allowlist applies to all endpoints.
- Endpoints that are not in this section return HTTP 403.

These console functions are not open to API tokens in this release: audit log search, ticket attachments, and task flow changes. Refer to [Endpoints That API Tokens Cannot Call](./index.md#endpoints-that-api-tokens-cannot-call).

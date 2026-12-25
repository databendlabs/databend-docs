---
title: Context Functions
---

This page provides reference information for the context-related functions in Databend. These functions return information about the current session, database, or system context.

:::note
Context functions cannot be used in persisted expressions (such as generated columns, default column values, or cluster keys).
:::

## Session Information Functions

| Function | Description | Example |
|----------|-------------|---------|
| [CONNECTION_ID](connection-id.md) | Returns the connection ID (UUID) for the current connection | `CONNECTION_ID()` → `'23cb06ec-583e-4eba-b790-7c8cf72a53f8'` |
| `CLIENT_SESSION_ID` | Returns the client session ID for the current session | `CLIENT_SESSION_ID()` |
| [CURRENT_USER](current-user.md) | Returns the user name and host for the current connection | `CURRENT_USER()` → `'root'@'%'` |
| [CURRENT_TENANT_ID](current-tenant-id.md) | Returns the current authenticated tenant ID | `CURRENT_TENANT_ID()` → `'provider_acct'` |
| `CURRENT_ROLE` | Returns the active primary role for the current session | `CURRENT_ROLE()` → `'account_admin'` |
| `CURRENT_SECONDARY_ROLES` | Returns the active secondary roles for the current session | `CURRENT_SECONDARY_ROLES()` |
| `CURRENT_AVAILABLE_ROLES` | Returns the roles available to the current user | `CURRENT_AVAILABLE_ROLES()` |
| `IS_ROLE_IN_SESSION` | Returns `true` if the specified role is active in the current session | `IS_ROLE_IN_SESSION('admin')` → `true` |
| [TIMEZONE](../05-datetime-functions/timezone.md) | Returns the current session timezone | `TIMEZONE()` → `'UTC'` |
| `GETVARIABLE` | Returns the value of a session variable | `GETVARIABLE('my_var')` |
| [LAST_QUERY_ID](last-query-id.md) | Returns the query ID of the last executed query | `LAST_QUERY_ID()` → `'01890a5d-ac96-7cc6-8128-01d71ab8b93e'` |

## Database Context Functions

| Function | Description | Example |
|----------|-------------|---------|
| [CURRENT_CATALOG](current-catalog.md) | Returns the name of the current catalog | `CURRENT_CATALOG()` → `'default'` |
| [DATABASE](database.md) | Returns the name of the current database | `DATABASE()` → `'default'` |
| `CURRENT_SCHEMA` | Returns the name of the current database (alias for `DATABASE`) | `CURRENT_SCHEMA()` → `'default'` |

## System Information Functions

| Function | Description | Example |
|----------|-------------|---------|
| [VERSION](version.md) | Returns the full version string of Databend | `VERSION()` → `'DatabendQuery v1.2.252-nightly-193ed56304'` |
| `CURRENT_VERSION` | Returns the current version of Databend | `CURRENT_VERSION()` |

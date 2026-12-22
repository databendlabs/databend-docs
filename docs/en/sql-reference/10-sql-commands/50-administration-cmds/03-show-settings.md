---
title: SHOW SETTINGS
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

Displays the effective values, built-in defaults, valid ranges, and active [Setting Levels](#setting-levels) of system settings in the current session.

- Query [`system.settings`](../../00-sql-reference/31-system-tables/system-settings.md) when you need SQL filtering, sorting, or joins over setting metadata.
- Update settings with [`SET`](02-set-global.md) or reset overrides with [`UNSET`](02-unset.md).

## Syntax

```sql
SHOW SETTINGS [ LIKE '<pattern>' | WHERE <expr> ] [ LIMIT <limit> ]
```

## Setting Levels

Databend resolves every setting strictly from highest to lowest precedence:

**`Query` > `Session` (`SESSION`) > `Node Config` (`LOCAL`) > `Global` (`GLOBAL`) > `Built-in Default` (`DEFAULT`)**

| Precedence | `level` Column | How It Is Configured | Scope |
|------------|----------------|----------------------|-------|
| 1 (Highest) | `SESSION` | [`SETTINGS (...)`](../20-query-syntax/settings.md) clause or [`SET_VAR`](03-set-var.md) hint | Single SQL statement only. |
| 2 | `SESSION` | `SET <name> = <value>` | Current client session only. |
| 3 | `LOCAL` | `[query.settings]` in `databend-query.toml` or `QUERY_SETTINGS_<NAME>` environment variable | Single `databend-query` node. Overrides `GLOBAL` (except `enterprise_license`, where `GLOBAL` takes precedence). |
| 4 | `GLOBAL` | `SET GLOBAL <name> = <value>` | Persisted in Meta service across all clusters in the tenant. |
| 5 (Lowest) | `DEFAULT` | Built into Databend | Fallback value when no override is active. |

## Examples

```sql
SHOW SETTINGS LIKE 'max_%' LIMIT 4;

┌───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│            name             │ value │ default │          range          │  level  │                                     description                                     │  type  │
├─────────────────────────────┼───────┼─────────┼─────────────────────────┼─────────┼─────────────────────────────────────────────────────────────────────────────────────┼────────┤
│ max_execute_time_in_seconds │ 0     │ 0       │ [0, 1844674407370955... │ DEFAULT │ Sets the maximum query execution time in seconds. Setting it to 0 means no limit.   │ UInt64 │
│ max_result_rows             │ 0     │ 0       │ [0, 1844674407370955... │ DEFAULT │ Sets the maximum number of rows that can be returned in a query result.             │ UInt64 │
│ max_storage_io_requests     │ 64    │ 64      │ [4, 10000]              │ DEFAULT │ Sets the maximum number of concurrent storage I/O requests.                         │ UInt64 │
│ max_threads                 │ 8     │ 8       │ [1, 1024]               │ DEFAULT │ Sets the maximum number of threads to execute a request.                            │ UInt64 │
└───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

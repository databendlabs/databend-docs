---
title: Audit Trail (system_history)
sidebar_label: Audit Trail
---

Databend records every SQL execution, object/column access, authentication event, operator execution profile, and node log in per-tenant `system_history` tables—enabling security compliance auditing and query diagnostics in standard SQL.

## System History Tables

| Table | What It Captures | Key Columns |
|-------|------------------|-------------|
| [`system_history.query_history`](/sql/sql-reference/system-history-tables/query-history) | Every SQL statement (`log_type`: `1`=Start, `2`=Finish, `3`=Error, `4`=Aborted) | `query_id`, `sql_user`, `query_kind`, `query_text`, `query_duration_ms`, `scan_bytes`, `written_rows`, `join_spilled_bytes`, `exception_code`, `exception_text`, `client_address` |
| [`system_history.access_history`](/sql/sql-reference/system-history-tables/access-history) | Read and modified databases, tables, columns, and stages (JSON arrays) | `query_id`, `query_start`, `user_name`, `base_objects_accessed`, `objects_modified`, `object_modified_by_ddl` |
| [`system_history.login_history`](/sql/sql-reference/system-history-tables/login-history) | All `LoginSuccess` and `LoginFailed` authentication attempts | `event_time`, `user_name`, `client_ip`, `handler`, `auth_type`, `event_type`, `error_message` |
| `system_history.profile_history` | Per-operator execution DAG statistics (`OutputRows`, `OutputBytes`, `InputRows`, `InputBytes`, `CpuTime`) | `timestamp`, `query_id`, `profiles` (`VARIANT`), `statistics_desc` |
| `system_history.log_history` | Structured node logs correlated by `query_id` and `warehouse_id` | `timestamp`, `log_level`, `target`, `warehouse_id`, `query_id`, `message`, `fields` |

## Common Audit & Diagnostic Queries

```sql
-- 1. Audit failed login attempts in the last 24 hours
SELECT event_time, user_name, client_ip, handler, error_message
FROM system_history.login_history
WHERE event_type = 'LoginFailed'
  AND event_time > now() - INTERVAL 24 HOUR
ORDER BY event_time DESC;

-- 2. Trace who read or modified tables/columns (for example, AI agent actions)
SELECT query_start, user_name, query_id, base_objects_accessed, objects_modified, object_modified_by_ddl
FROM system_history.access_history
WHERE query_start > now() - INTERVAL 24 HOUR
ORDER BY query_start DESC
LIMIT 50;

-- 3. Find slow (> 5s) or failed queries in the last hour
SELECT query_id, sql_user, query_duration_ms, scan_bytes, exception_code, exception_text, query_text
FROM system_history.query_history
WHERE (query_duration_ms > 5000 OR exception_code != 0)
  AND event_time > now() - INTERVAL 1 HOUR
ORDER BY event_time DESC
LIMIT 20;

-- 4. Inspect operator-level execution profile for a specific query_id
SELECT query_id, profiles
FROM system_history.profile_history
WHERE query_id = '<query-id>';
```

To trace upstream and downstream table or column dependencies across views and pipelines, see [Data Lineage](/guides/data-management/data-lineage).

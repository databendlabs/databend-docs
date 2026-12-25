---
title: Obtaining Server Logs
sidebar_label: Server Logs
---

When troubleshooting query errors or node issues in a self-hosted deployment, inspect both node log files and query history.

## 1. Check Node Log Files

`databend-query` and `databend-meta` write structured logs to the directory configured under `[log.file]` (by default `.databend/logs`). Timestamps are recorded in UTC.

```bash
# View recent error entries in databend-query logs
grep -i "ERROR" .databend/logs/databend-query*.log | tail -n 50
```

Configure log level, directory, rotation, or stderr output in [`databend-query.toml`](/guides/self-hosted/references/node-config/query-config#log-section) and [`databend-meta.toml`](/guides/self-hosted/references/node-config/metasrv-config#log-configuration).

## 2. Inspect Failed Queries with SQL

When history logging is enabled, query [`system_history.query_history`](/sql/sql-reference/system-history-tables/query-history) for failed statements and error codes:

```sql
SELECT event_time, query_id, sql_user, exception_code, exception_text, query_text
FROM system_history.query_history
WHERE exception_code != 0
ORDER BY event_time DESC
LIMIT 20;
```

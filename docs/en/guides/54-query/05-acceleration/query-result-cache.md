---
title: Query Result Cache
sidebar_label: Query Result Cache
sidebar_position: 7
---

Query result caching persists compact query outputs in object storage and serves repeated queries in milliseconds while the underlying table snapshots remain unchanged.

## When to Use

- **High-concurrency BI dashboards & KPI boards**: Serve identical chart and metric queries across concurrent user sessions in milliseconds without repeating aggregations.
- **Interactive post-filtering, sorting, and pagination**: Query the output of a just-executed analytical query directly via [`RESULT_SCAN(LAST_QUERY_ID())`](/sql/sql-functions/table-functions/result-scan) for drill-down or export.
- **Read-heavy reporting marts**: Boost throughput on tables loaded on batch or micro-batch schedules—cached entries stay strongly consistent by invalidating automatically whenever underlying table data changes.

## Quick Start

```sql
-- 1. Enable for the current session (or use SET GLOBAL for all sessions)
SET enable_query_result_cache = 1;

-- Optional: include sub-second queries during testing
SET query_result_cache_min_execute_secs = 0;

-- 2. Run an analytical query (result is persisted in cache)
SELECT region, count(*) AS orders, sum(amount) AS revenue
FROM orders
WHERE order_date >= '2026-01-01'
GROUP BY region;

-- 3. Repeated runs return in milliseconds while `orders` is unchanged and within TTL
SELECT region, count(*) AS orders, sum(amount) AS revenue
FROM orders
WHERE order_date >= '2026-01-01'
GROUP BY region;

-- 4. Post-filter the last query's cached output or inspect cache metadata
SELECT * FROM RESULT_SCAN(LAST_QUERY_ID()) WHERE revenue > 100000;
SELECT query_id, result_size, num_rows, active_result_scan FROM system.query_cache;
```

## Cache Matching & Settings

Databend reuses a cached result across sessions when:

- The **normalized SQL AST**, active session settings (such as timezone), resolved objects, and active row-access / masking policies match.
- The original run took at least `query_result_cache_min_execute_secs`, produced at most `query_result_cache_max_bytes`, and is within `query_result_cache_ttl_secs`.
- Underlying table snapshots have not changed since caching (or `query_result_cache_allow_inconsistent = 1` is enabled for eventual-consistency dashboards).

All settings accept both session (`SET`) and global (`SET GLOBAL`) scope:

| Setting | Default | Description |
|---------|---------|-------------|
| `enable_query_result_cache` | `0` | Enables (`1`) or disables (`0`) query result caching |
| `query_result_cache_min_execute_secs` | `1` | Minimum seconds to fetch the first block before caching |
| `query_result_cache_max_bytes` | `1048576` (`1 MiB`) | Maximum result size in bytes eligible for caching |
| `query_result_cache_ttl_secs` | `300` (`5 min`) | Time-to-live in seconds before a cached entry expires |
| `query_result_cache_allow_inconsistent` | `0` | Set `1` to serve cached results within TTL even after table updates |

## Related Commands

| Command | Purpose |
|---------|---------|
| [`SET`](/sql/sql-commands/administration-cmds/set-var) / [`SET GLOBAL`](/sql/sql-commands/administration-cmds/set-global) | Enable and tune query result cache settings |
| [`RESULT_SCAN('<query_id>')`](/sql/sql-functions/table-functions/result-scan) | Query the cached output of a previous query (often paired with `LAST_QUERY_ID()`) |
| `SELECT * FROM system.query_cache` | Inspect cached query metadata, sizes, row counts, and expiration |

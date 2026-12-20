---
title: Dynamic Tables
sidebar_label: Dynamic Tables
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.945"/>

A **Dynamic Table** materializes the result of a SQL query across one or more Fuse tables upon creation and rebuilds atomically when you run [`REFRESH DYNAMIC TABLE`](/sql/sql-commands/ddl/dynamic-table/ddl-refresh-dynamic-table).

## 1. Create & Refresh a Dynamic Table {/* #dynamic-tables */}

```sql
-- 1. Create and immediately materialize a joined/aggregated result
CREATE OR REPLACE DYNAMIC TABLE customer_totals AS
SELECT
    c.customer_name,
    COUNT(*) AS order_cnt,
    SUM(o.amount) AS total_amount
FROM orders AS o
JOIN customers AS c ON o.customer_id = c.customer_id
GROUP BY c.customer_name;

-- 2. Query the stored result directly
SELECT * FROM customer_totals ORDER BY total_amount DESC;

-- 3. Rebuild complete result after upstream loads (can also be scheduled in a Task)
REFRESH DYNAMIC TABLE customer_totals;
```

- **Read isolation**: Source mutations do not alter `customer_totals` until `REFRESH DYNAMIC TABLE` completes. If a refresh fails, readers continue querying the previous snapshot without interruption.
- **Schema updates**: To change the defining query, rerun [`CREATE OR REPLACE DYNAMIC TABLE`](/sql/sql-commands/ddl/dynamic-table/ddl-create-dynamic-table); direct DML writes (`INSERT` / `UPDATE` / `DELETE`) to a dynamic table are rejected.

## 2. Dynamic Table vs. Other Primitives

| Primitive | Refresh Mode | Multi-Table Joins | Best For |
|-----------|--------------|-------------------|----------|
| **Dynamic Table** | Explicit full rebuild (`REFRESH DYNAMIC TABLE`) | Yes | Precomputed multi-table reporting tables refreshed after batch loads |
| **[Materialized View](/sql/sql-commands/ddl/view/materialized-view)** | Automatic incremental update on write | Single base table | Real-time single-table pre-aggregations |
| **[View](/sql/sql-commands/ddl/view/ddl-create-view)** | Evaluated on read (no stored data) | Yes | Lightweight reusable SQL logic |
| **[`Streams`](./01-streams.md) + [`Tasks`](./02-tasks.md)** | Incremental CDC (`INSERT` / `MERGE`) | Yes | High-volume pipelines that process only changed rows |

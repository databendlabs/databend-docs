---
title: Cluster Key
sidebar_label: Cluster Key
sidebar_position: 1
---

Cluster keys organize Parquet blocks in sorted order along your most-filtered columns, allowing Databend to read only matching blocks from object storage for range filters, point lookups, and ordered scans.

## When to Use

- **Selective filters on large fact or event tables**: Speed up queries that repeatedly filter by `tenant_id`, `customer_id`, `region`, `status`, or date/timestamp columns (`=`, `IN`, `BETWEEN`).
- **Composite leading-column filters**: Combine a leading equality column with a range column (for example, `CLUSTER BY (tenant_id, event_time)` or `CLUSTER BY (region, order_date)`) to prune blocks across common multi-column filters.
- **Fine-grained pruning inside partitions**: Pair [`PARTITION BY`](partition-by.md) (for example, by day or month) with `CLUSTER BY` (for example, by `tenant_id`) to isolate time windows and prune blocks inside each partition.

## Quick Start

```sql
-- 1. Define a cluster key at table creation (bulk loads via COPY INTO / REPLACE INTO sort automatically)
CREATE TABLE orders (
  order_id   BIGINT,
  order_date DATE,
  region     VARCHAR,
  amount     DECIMAL(18, 2)
) CLUSTER BY (region, order_date);

-- Or attach / update a cluster key on an existing table
ALTER TABLE orders CLUSTER BY (region, order_date);

-- 2. Sort existing or incrementally written blocks online
OPTIMIZE TABLE orders RECLUSTER;

-- 3. Confirm block pruning in EXPLAIN (`blocks: <range pruning: total to scanned>`)
EXPLAIN
SELECT sum(amount)
FROM orders
WHERE region = 'us-west' AND order_date >= '2026-01-01';
```

## Choosing & Maintaining Keys

- **Column ordering**: Place the most frequently filtered leading column first, followed by range columns (for example, `CLUSTER BY (region, order_date)`).
- **Column selection**: Pick medium-to-high cardinality filter columns (dates, tenant IDs, region + timestamp). For long strings sharing a common prefix, cluster on a distinguishing `substring(...)` or extracted key (block Zone Maps index the first 8 bytes of string values). Cluster expressions must be deterministic built-in expressions—see [Persisted Expression Restrictions](/sql/sql-commands/ddl/table/ddl-create-table#persisted-expression-restrictions).
- **Monitoring & batched maintenance**: Check overlap via [`clustering_information`](/sql/sql-functions/system-functions/clustering_information) (`average_depth < 2` indicates a well-clustered table), and use `WHERE` / `LIMIT` to recluster hot windows incrementally:

```sql
SELECT * FROM clustering_information('default', 'orders');
OPTIMIZE TABLE orders RECLUSTER WHERE order_date >= '2026-01-01' LIMIT 500;
```

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE TABLE ... CLUSTER BY`](/sql/sql-commands/ddl/clusterkey/dml-set-cluster-key) | Define a cluster key on a new table |
| [`ALTER TABLE ... CLUSTER BY`](/sql/sql-commands/ddl/clusterkey/dml-alter-cluster-key) | Add or change the cluster key on an existing table |
| [`OPTIMIZE TABLE ... RECLUSTER`](/sql/sql-commands/maintenance/optimize-table#recluster-syntax) | Reorganize overlapping blocks online (`FINAL`, `WHERE`, and `LIMIT` supported) |
| [`ALTER TABLE ... DROP CLUSTER KEY`](/sql/sql-commands/ddl/clusterkey/dml-drop-cluster-key) | Remove a cluster key definition |

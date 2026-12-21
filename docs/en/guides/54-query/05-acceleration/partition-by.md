---
title: Table Partitioning
sidebar_label: Table Partitioning
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

`PARTITION BY` physically separates a Fuse table into independent partitions so queries target only matching time windows, business dimensions, or hash buckets without scanning unrelated partitions.

## When to Use

- **Time-series logs, events, and billing tables**: Partition by day or month (`DATE_TRUNC(day, event_time)`) so dashboards and recent-window analytics target only active time slices.
- **Multi-tenant, regional, or high-cardinality entity isolation**: Partition directly on bounded dimensions (`region`, `tier`), or map high-cardinality IDs into a fixed number of buckets (`BUCKET(32, customer_id)`) for fast point and tenant queries.
- **High-throughput parallel ingestion**: Pair `PARTITION BY` with `WRITE_DISTRIBUTION_MODE = 'hash'` to group unsorted concurrent writes into clean, well-sized partition blocks.
- **Layered pruning with Cluster Keys**: Combine `PARTITION BY` for coarse partition isolation with [`CLUSTER BY`](00-cluster-key.md) for sorted block pruning inside each partition.

## Quick Start

```sql
-- 1. Partition by day and cluster within each day by tenant_id
CREATE TABLE events (
  event_id   BIGINT,
  tenant_id  BIGINT,
  event_time TIMESTAMP,
  event_type STRING
)
PARTITION BY (DATE_TRUNC(day, event_time))
CLUSTER BY (tenant_id, event_time);

INSERT INTO events VALUES
  (1, 10, '2026-07-08 10:00:00', 'login'),
  (2, 10, '2026-07-08 18:30:00', 'purchase'),
  (3, 20, '2026-07-09 09:15:00', 'logout');

-- 2. Verify partition pruning in EXPLAIN (`partitions total: 2` -> `partitions scanned: 1`)
EXPLAIN
SELECT * FROM events
WHERE event_time >= TIMESTAMP '2026-07-08'
  AND event_time <  TIMESTAMP '2026-07-09';
```

## Partitioning Strategies

| Strategy | Syntax Example | Best Fit |
|----------|----------------|----------|
| **Time-based** | `PARTITION BY (DATE_TRUNC(day, event_time))` | Event and log streams queried by day or month |
| **Identity** | `PARTITION BY (region)` | Bounded-cardinality business dimensions (region, country, tier) |
| **Hash (`BUCKET`)** | `PARTITION BY (BUCKET(32, customer_id))` | High-cardinality equality lookups on integers, strings, dates, or timestamps ([`BUCKET()`](/sql/sql-functions/hash-functions/bucket) count: `1..4294967295`) |
| **Composite** | `PARTITION BY (DATE_TRUNC(month, event_time), BUCKET(16, tenant_id))` | Multi-dimensional isolation; each expression references **one** source column |

Partition expressions must be deterministic built-in expressions (no session-context functions, UDFs, or implicit `array_sort()` null order). Referenced columns cannot be dropped or retyped; renaming a column updates the partition expression automatically. See [Persisted Expression Restrictions](/sql/sql-commands/ddl/table/ddl-create-table#persisted-expression-restrictions).

## Hash-Distributed Writes {/* #hash-distributed-writes */}

<FunctionDescription description="Introduced or updated: v1.2.952"/>

For parallel or unsorted writes (`INSERT`, `REPLACE INTO`, `INSERT ALL` / `INSERT FIRST`, `MERGE INTO`), set `WRITE_DISTRIBUTION_MODE = 'hash'` (or `ORDER BY` the partition expression on `INSERT ... SELECT`) so rows are grouped by partition key before writing:

```sql
CREATE TABLE customer_events (
  customer_id BIGINT,
  event_time  TIMESTAMP,
  payload     VARIANT
)
PARTITION BY (BUCKET(32, customer_id))
WRITE_DISTRIBUTION_MODE = 'hash';
```

## Managing Existing Tables

### Adding or Changing a Partition Key {/* #add-partition-key-to-existing-table */}

`ALTER TABLE ... PARTITION BY` updates metadata for future writes. On a table that already contains data, rewrite the table sorted by the partition expression so existing rows are physically partitioned (required before running `UPDATE`, `DELETE`, or `MERGE INTO` on historical rows):

```sql
-- Drop the existing key first when changing partition keys, then rewrite sorted
ALTER TABLE events DROP PARTITION KEY;
ALTER TABLE events PARTITION BY (DATE_TRUNC(month, event_time));
INSERT OVERWRITE events SELECT * FROM events ORDER BY DATE_TRUNC(month, event_time);
```

### Updating a Row's Partition Key Value {/* #updating-the-partition-key-value-of-a-row */}

`UPDATE` and `MERGE INTO` can modify a row's partition key value; Databend automatically moves the row to the target partition.

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE TABLE ... PARTITION BY`](/sql/sql-commands/ddl/table/ddl-create-table) | Create a partitioned Fuse table (optionally with `WRITE_DISTRIBUTION_MODE = 'hash'`) |
| [`ALTER TABLE ... PARTITION BY`](/sql/sql-commands/ddl/table/alter-table) | Attach a partition key to a table |
| [`ALTER TABLE ... DROP PARTITION KEY`](/sql/sql-commands/ddl/table/alter-table) | Remove partition metadata and reset `WRITE_DISTRIBUTION_MODE` to `'none'` |
| [`BUCKET()`](/sql/sql-functions/hash-functions/bucket) | Map high-cardinality keys into a fixed number of hash partitions |

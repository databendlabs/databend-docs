---
title: OPTIMIZE TABLE
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

`OPTIMIZE TABLE` maintains the physical layout and derived structures of a Fuse table online without blocking concurrent writes.

`OPTIMIZE TABLE` writes new snapshots and preserves historical files for Time Travel. Run [`VACUUM ALL`](02-vacuum-all.md) to reclaim storage after old snapshots expire.

## Syntax

```sql
-- 1. Recommended: automatic maintenance (COMPACT -> RECLUSTER if clustered -> single-pass REFRESH)
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>

-- 2. Backfill missing STORED columns, indexes, and virtual columns in one scan without rewriting blocks
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  REFRESH [ WHERE <condition> ] [ LIMIT <segment_count> ]

-- 3. Batch-refresh derived data across all tables in a database (or current catalog)
OPTIMIZE TABLES [ FROM [ <catalog>. ]<database> ]
  REFRESH [ LIMIT <segment_count> ]

-- 4. Run one or more targeted stages in canonical order (COMPACT -> RECLUSTER -> REFRESH)
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  <action> [ , <action> ... ]
```

Where `<action>` is one of:

- `COMPACT [ SEGMENT ] [ LIMIT <segment_count> ]`
- `RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]`
- `REFRESH [ INDEX [ (<index_name>, ...) ] | STORED COLUMN [ (<col_name>, ...) ] | VIRTUAL COLUMN [ OVERWRITE ] ] [ WHERE <condition> ] [ LIMIT <segment_count> ]`

## What Default `OPTIMIZE TABLE` Does

Running `OPTIMIZE TABLE [<db>.]<table>` without explicit actions executes up to three stages in canonical order. Each stage commits independently and returns one report row:

| Order | Stage | Equivalent Operation & Behavior | When Executed |
|-------|-------|---------------------------------|---------------|
| **1** | `COMPACT` | Merges small Parquet blocks and fragmented segments, drops [TTL-expired rows](../00-ddl/01-table/90-alter-table.md#row-level-ttl), and builds all `SYNC`/`ASYNC` secondary indexes and `VARIANT` virtual columns inline on rewritten blocks | Always (`CLEAN` if already compact) |
| **2** | `RECLUSTER` | Runs 1 pass of [`CLUSTER BY`](/guides/query/acceleration/cluster-key) sorting on overlapping blocks (not `FINAL`), drops TTL-expired rows, and builds all indexes and virtual columns inline | Only if `CLUSTER BY` is defined |
| **3** | `REFRESH` | Scans remaining untouched blocks in a single pass to backfill any missing `STORED` columns, secondary indexes (`INVERTED`, `NGRAM`, `VECTOR`, `SPATIAL`), and `VARIANT` virtual columns without rewriting base data blocks | Always (`CLEAN` if nothing is missing) |

## Examples & Output

```sql
-- 1. Recommended routine maintenance (runs COMPACT -> 1-pass RECLUSTER if clustered -> single-pass REFRESH)
OPTIMIZE TABLE default.orders;
```

Sample output:

```text
+----------+--------+-----------+--------+---------------+--------------+------------------+----------------------+------------+---------------+-------------+-------+
| database | table  | action    | status | blocks_before | blocks_after | refreshed_blocks | components           | read_bytes | written_bytes | duration_ms | error |
+----------+--------+-----------+--------+---------------+--------------+------------------+----------------------+------------+---------------+-------------+-------+
| default  | orders | COMPACT   | DONE   |            42 |           25 |                0 | -                    |   83886080 |      79691776 |        1420 | NULL  |
| default  | orders | RECLUSTER | DONE   |            25 |           24 |                0 | -                    |  268435456 |     262144000 |        4850 | NULL  |
| default  | orders | REFRESH   | DONE   |            24 |           24 |                8 | stored+index+virtual |  134217728 |      41943040 |        2110 | NULL  |
+----------+--------+-----------+--------+---------------+--------------+------------------+----------------------+------------+---------------+-------------+-------+
```

`status` reports `DONE`, `CLEAN` (no work needed), `PARTIAL_LIMIT` (`LIMIT` reached with work remaining), `SKIPPED_BUSY`, or `FAILED`. In a multi-node cluster, Databend distributes work across Query nodes automatically.

```sql
-- 2. Full cluster-key convergence (multi-pass RECLUSTER FINAL) + derived-data refresh
OPTIMIZE TABLE default.orders COMPACT, RECLUSTER FINAL, REFRESH;

-- 3. Backfill newly added STORED columns and indexes on an existing table in one scan
OPTIMIZE TABLE default.products REFRESH;

-- 4. Preview planned maintenance stages without modifying data
EXPLAIN OPTIMIZE TABLE default.orders;
```

## Targeted Stage Options

Use individual actions only when you need to bound work to a specific stage, filter window, or segment count.

### Block & Segment Compaction (`COMPACT`) {/* #block-compaction */}

{/* #segment-compaction */}

- `COMPACT [ LIMIT <segment_count> ]`: Merges small Parquet blocks and fragmented segments while keeping all synchronous and asynchronous indexes and virtual columns up to date.
- `COMPACT SEGMENT [ LIMIT <segment_count> ]`: Merges fragmented segment metadata files only, without rewriting Parquet blocks (useful after high-frequency micro-commits when `block_count / segment_count < 100` in [`FUSE_SNAPSHOT`](../../20-sql-functions/16-system-functions/fuse_snapshot.md)).

```sql
OPTIMIZE TABLE default.events COMPACT LIMIT 100;
OPTIMIZE TABLE default.events COMPACT SEGMENT;
```

### Re-clustering (`RECLUSTER`) {/* #recluster-syntax */}

Re-sorts overlapping blocks on a table or materialized view with a [Cluster Key](/guides/query/acceleration/cluster-key) when `average_depth` in [`CLUSTERING_INFORMATION`](../../20-sql-functions/16-system-functions/clustering_information.md) grows above `2.0`.

| Option | Description |
|--------|-------------|
| `FINAL` | Repeats re-clustering passes until the target data converges instead of running a single pass. |
| `WHERE <condition>` | Restricts re-clustering to blocks matching `<condition>` (tables only; not supported on materialized views). |
| `LIMIT <segment_count>` | Caps the latest segments inspected in one pass (defaults to `max_threads * 4`). |

```sql
-- Re-cluster a recent window, or run FINAL until converged
OPTIMIZE TABLE default.orders RECLUSTER WHERE order_date >= '2026-01-01' LIMIT 500;
OPTIMIZE TABLE default.orders RECLUSTER FINAL;
```

<DetailsWrap>

<details>
<summary>Notes on Materialized Views and TTL Cleanup</summary>

- **Materialized views**: Support `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL] [LIMIT <n>]` without `WHERE` (Enterprise Edition). Re-clustering reorganizes physical blocks and does not replace `REFRESH MATERIALIZED VIEW`.
- **Automatic TTL cleanup**: `COMPACT` and `RECLUSTER` automatically drop expired rows on tables with a [`TTL`](../00-ddl/01-table/90-alter-table.md#row-level-ttl) definition (skipped for `RECLUSTER WHERE` and explicit transactions). Set `SET enable_maintenance_ttl = 0` to opt out for the current session.

</details>

</DetailsWrap>

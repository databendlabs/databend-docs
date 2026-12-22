---
title: OPTIMIZE TABLE
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`OPTIMIZE TABLE` reorganizes physical storage of a Fuse table or materialized view—merging fragmented metadata segments, merging small Parquet blocks, or sorting blocks by cluster key—to keep scan pruning fast after frequent writes, updates, or deletes.

`OPTIMIZE TABLE` writes a new snapshot and preserves historical files for Time Travel. To reclaim object-storage space once expired snapshots age out, run [`VACUUM ALL`](02-vacuum-all.md).

## Syntax

```sql
-- 1. Merge fragmented metadata segments (metadata-only, no Parquet rewrite)
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  COMPACT SEGMENT [ LIMIT <segment_count> ]

-- 2. Merge small Parquet blocks and segments (also re-clusters if a cluster key exists)
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  COMPACT [ LIMIT <segment_count> ]

-- 3. Reorganize blocks by cluster key on a table or materialized view
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<target_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]
```

In a multi-node cluster, Databend distributes block compaction and re-clustering across Query nodes automatically.

## Operations

### 1. Segment Compaction (`COMPACT SEGMENT`) {/* #segment-compaction */}

Fuse organizes up to `1,000` Parquet blocks per metadata segment (`100 MiB` uncompressed or `1,000,000` rows per full block). High-frequency micro-commits can create many segments that each reference only a few blocks, increasing metadata I/O.

`COMPACT SEGMENT` merges small segment metadata files without rewriting Parquet data blocks:

- **When to run**: `block_count / segment_count < 100` in [`FUSE_SNAPSHOT`](../../20-sql-functions/16-system-functions/fuse_snapshot.md).
- **`LIMIT <segment_count>`**: Inspects only the newest `<segment_count>` segments. Omit `LIMIT` periodically to merge older fragmented segments.

```sql
-- Diagnose segment fragmentation
SELECT
  block_count,
  segment_count,
  IF(block_count / segment_count < 100, 'Run COMPACT SEGMENT', 'Healthy') AS advice
FROM fuse_snapshot('default', 'events')
LIMIT 1;

-- Merge the newest 50 segments, or omit LIMIT to merge all fragmented segments
OPTIMIZE TABLE default.events COMPACT SEGMENT LIMIT 50;
OPTIMIZE TABLE default.events COMPACT SEGMENT;
```

### 2. Block Compaction (`COMPACT`) {/* #block-compaction */}

Run `COMPACT` when streaming inserts, updates, or deletes leave many small Parquet blocks (average uncompressed block size well below `50 MiB`). When both segments and blocks are fragmented, run `COMPACT SEGMENT` first and `COMPACT` second.

- **When to run**: `bytes_uncompressed / block_count < 50 MiB` in `FUSE_SNAPSHOT`.
- **`LIMIT <segment_count>`**: Bounds compaction to the latest `<segment_count>` segments. If the table defines a cluster key, Databend also re-clusters the compacted blocks.

```sql
-- Diagnose small-block fragmentation
SELECT
  block_count,
  humanize_size(bytes_uncompressed / block_count) AS avg_uncompressed_block,
  IF(bytes_uncompressed / block_count / 1024 / 1024 < 50, 'Run COMPACT', 'Healthy') AS advice
FROM fuse_snapshot('default', 'events')
LIMIT 1;

-- Compact blocks, then reclaim expired historical files
OPTIMIZE TABLE default.events COMPACT;
VACUUM ALL;
```

### 3. Re-clustering (`RECLUSTER`) {/* #recluster-syntax */}

Run `RECLUSTER` on a table or materialized view with a [Cluster Key](/guides/query/acceleration/cluster-key) when incremental writes increase block key-range overlap and degrade pruning. Databend reuses compatible inverted indexes automatically while merging blocks.

| Option | Description |
|--------|-------------|
| `FINAL` | Repeats re-clustering passes until the target data converges instead of stopping after one pass. |
| `WHERE <condition>` | Restricts re-clustering to blocks matching `<condition>` (ordinary tables only; not supported on materialized views). |
| `LIMIT <segment_count>` | Caps the number of latest segments considered in one pass (defaults to `max_threads * 4`). |

:::note
- Avoid running concurrent `INSERT`, `UPDATE`, `DELETE`, or `MERGE` statements on the same table while `RECLUSTER` (especially `RECLUSTER FINAL`) is running.
- Materialized views support `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL] [LIMIT <n>]` without `WHERE` (Enterprise Edition). Re-clustering reorganizes physical storage and does not replace `REFRESH MATERIALIZED VIEW`.
:::

```sql
-- Inspect overlap depth via clustering_information (< 2.0 indicates healthy linear clustering)
SELECT cluster_key, type, info
FROM clustering_information('default', 'orders');

-- Re-cluster a recent partition window, or run FINAL until fully converged
OPTIMIZE TABLE default.orders RECLUSTER WHERE order_date >= '2026-01-01' LIMIT 500;
OPTIMIZE TABLE default.orders RECLUSTER FINAL;
```

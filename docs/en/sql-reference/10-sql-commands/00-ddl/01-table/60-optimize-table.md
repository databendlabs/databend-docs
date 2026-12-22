---
title: OPTIMIZE TABLE
sidebar_position: 8
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`OPTIMIZE TABLE` compacts small metadata segments and Parquet blocks—or re-clusters rows by cluster key—to keep scan performance high after frequent writes, updates, or deletes.

Compaction and re-clustering write new snapshots and leave historical files intact for Time Travel. To reclaim object storage after expired snapshots age out, run [`VACUUM TABLE`](../../50-administration-cmds/09-vacuum-table.md).

## Syntax Overview

```sql
-- 1. Merge small metadata segments without rewriting Parquet data blocks
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name> COMPACT SEGMENT [ LIMIT <segment_count> ]

-- 2. Merge small Parquet blocks and segments (and re-cluster if a cluster key exists)
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name> COMPACT [ LIMIT <segment_count> ]

-- 3. Reorganize blocks by cluster key on a table or materialized view
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name> RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]
```

In a multi-node cluster, Databend distributes block compaction and re-clustering across Query nodes automatically.

## Choosing an Operation

### Segment Compaction {/* #segment-compaction */}

Fuse organizes up to `1,000` Parquet blocks per metadata segment (`100 MiB` uncompressed or `1,000,000` rows per full block). Frequent small commits can create many segments that each hold only a few blocks, increasing metadata read overhead.

`COMPACT SEGMENT` merges small segment metadata files without rewriting Parquet data blocks:

- **Diagnose**: Run `COMPACT SEGMENT` when `block_count / segment_count < 100`:
  ```sql
  SELECT
    block_count,
    segment_count,
    IF(block_count / segment_count < 100, 'Run COMPACT SEGMENT', 'Healthy') AS advice
  FROM fuse_snapshot('your_database', 'your_table')
  LIMIT 1;
  ```
- **`LIMIT <segment_count>`**: Inspects only the newest `<segment_count>` segments. Omit `LIMIT` periodically so older fragmented segments are merged as well.

```sql
-- Merge only the newest 50 segments
OPTIMIZE TABLE default.my_database.my_table COMPACT SEGMENT LIMIT 50;

-- Merge all fragmented segments in the current snapshot
OPTIMIZE TABLE my_database.my_table COMPACT SEGMENT;
```

### Block Compaction {/* #block-compaction */}

Run `COMPACT` when streaming inserts, updates, or deletes leave many small Parquet blocks (average uncompressed block size well below `50 MiB`). When both segments and blocks are fragmented, run `COMPACT SEGMENT` first and `COMPACT` second.

- **Diagnose**:
  ```sql
  SELECT
    block_count,
    humanize_size(bytes_uncompressed / block_count) AS avg_uncompressed_block,
    IF(bytes_uncompressed / block_count / 1024 / 1024 < 50, 'Run COMPACT', 'Healthy') AS advice
  FROM fuse_snapshot('your_database', 'your_table')
  LIMIT 1;
  ```
- **`LIMIT <segment_count>`**: Bounds compaction work to the latest `<segment_count>` segments. If the table defines a cluster key, Databend also re-clusters the compacted data.

```sql
-- Compact blocks in the latest 50 segments
OPTIMIZE TABLE my_database.my_table COMPACT LIMIT 50;

-- Full compaction followed by storage reclamation for expired snapshots
OPTIMIZE TABLE my_database.my_table COMPACT;
VACUUM TABLE my_database.my_table;
```

### Re-clustering with OPTIMIZE TABLE {/* #recluster-syntax */}

Use `OPTIMIZE TABLE ... RECLUSTER` to reorganize blocks according to the target's cluster key:

```sql
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ];
```

- **`FINAL`**: Repeats re-clustering rounds until the selected data is well clustered instead of stopping after a single pass.
- **`WHERE <condition>`**: Restricts re-clustering to matching partitions or blocks on ordinary tables.
- **Materialized views**: Supported without `WHERE` (requires an Enterprise Edition license). See [Materialized Views](../05-view/materialized-view.md#optimize-mv-recluster).
- **Compatibility aliases**: `ALTER TABLE ... RECLUSTER` and `ALTER MATERIALIZED VIEW ... RECLUSTER` remain supported aliases for existing scripts. For detailed clustering diagnostics (`clustering_information`), see [RECLUSTER TABLE](../06-clusterkey/dml-recluster-table.md).

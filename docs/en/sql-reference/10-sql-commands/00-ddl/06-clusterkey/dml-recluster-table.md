---
title: RECLUSTER TABLE
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

Reorganizes storage blocks of a clustered table (or materialized view) according to its cluster key to reduce block overlap and improve pruning. For when to define and maintain cluster keys, see [Cluster Key](/guides/query/acceleration/cluster-key) and [Cluster Key DDL](index.md#re-clustering-table).

## Syntax {/* #optimize-recluster */}

Use the canonical [`OPTIMIZE TABLE`](../01-table/60-optimize-table.md#recluster-syntax) syntax for new workloads (`ALTER TABLE ... RECLUSTER` remains a supported compatibility alias):

```sql
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]

-- Compatibility alias
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]
```

| Option | Description |
|--------|-------------|
| `FINAL` | Continuously runs re-clustering passes until the target data is fully clustered, rather than executing a single bounded pass. |
| `WHERE <condition>` | Restricts re-clustering to blocks matching `<condition>` (ordinary tables only; not supported on materialized views). |
| `LIMIT <segment_count>` | Caps the number of latest segments considered in one pass (defaults to `max_threads * 4`). |

## Usage Notes

- **Distributed execution**: In a cluster, Databend schedules re-clustering across Query nodes automatically and reuses compatible inverted indexes when merging blocks.
- **Concurrent DML**: Avoid running concurrent `INSERT`, `UPDATE`, `DELETE`, or `MERGE` statements on the same table while `RECLUSTER` (especially `RECLUSTER FINAL`) is in progress.
- **Materialized views**: Use `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL]` (without `WHERE`). See [Materialized Views](../05-view/materialized-view.md#optimize-mv-recluster).
- **Legacy `IF EXISTS` alias**: Accepted in `ALTER TABLE IF EXISTS ... RECLUSTER` for parser compatibility, but confirm that the target table exists before running maintenance.

## Examples

```sql
CREATE TABLE t (a INT, b INT) CLUSTER BY (a + 1);

INSERT INTO t VALUES (1, 1), (3, 3);
INSERT INTO t VALUES (2, 2), (5, 5);
INSERT INTO t VALUES (4, 4);

-- Inspect overlap depth before re-clustering
SELECT cluster_key, type, info
FROM clustering_information('default', 't')\G
*************************** 1. row ***************************
cluster_key: (a + 1)
       type: linear
       info: {"average_depth":2.0,"average_overlaps":1.3333,"block_depth_histogram":{"00002":3},"constant_block_count":1,"max_depth":2,"p95_depth":2,"p99_depth":2,"total_block_count":3}

-- Re-cluster matching blocks until fully converged
OPTIMIZE TABLE t RECLUSTER FINAL WHERE a != 4;

SELECT cluster_key, type, info
FROM clustering_information('default', 't')\G
*************************** 1. row ***************************
cluster_key: (a + 1)
       type: linear
       info: {"average_depth":2.0,"average_overlaps":1.0,"block_depth_histogram":{"00002":2},"constant_block_count":1,"max_depth":2,"p95_depth":2,"p99_depth":2,"total_block_count":2}
```

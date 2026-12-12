---
title: CLUSTERING_INFORMATION
---

Returns clustering information of a table.

## Syntax

```sql
CLUSTERING_INFORMATION('<database_name>', '<table_name>' [, '<cluster_key>'])
```

`<cluster_key>` is optional. Use it to check a table against a different cluster key. A table without a cluster key requires it.

## Output

| Column        | Description                                       |
|---------------|---------------------------------------------------|
| `cluster_key` | The cluster key.                                  |
| `type`        | The cluster type: `linear` or `hilbert`.          |
| `timestamp`   | The time of the table snapshot.                   |
| `info`        | The clustering metrics, as a VARIANT. See below.  |

Metrics in `info`:

| Metric                  | Description                                                                 |
|-------------------------|-----------------------------------------------------------------------------|
| `total_block_count`     | The number of blocks.                                                       |
| `constant_block_count`  | The number of blocks that contain only one cluster key value.               |
| `average_overlaps`      | The average number of blocks that overlap with each block. Lower is better. |
| `average_depth`         | The average overlap depth of the blocks. Lower is better.                   |
| `max_depth`             | The maximum overlap depth.                                                  |
| `p95_depth`, `p99_depth` | The 95th and 99th percentile of the overlap depth.                         |
| `block_depth_histogram` | The number of blocks at each depth. More blocks at low depths is better.    |

A `hilbert` cluster key returns only `total_block_count`, `constant_block_count`, `average_overlaps`, and `max_depth`.

To read one metric, use `info:<metric>`. For example, `info:average_depth::FLOAT`.

## Examples

```sql
CREATE TABLE mytable(a int, b int) CLUSTER BY(a+1);

INSERT INTO mytable VALUES(1,1),(3,3);
INSERT INTO mytable VALUES(2,2),(5,5);
INSERT INTO mytable VALUES(4,4);

SELECT * FROM CLUSTERING_INFORMATION('default','mytable')\G
*************************** 1. row ***************************
cluster_key: (a + 1)
       type: linear
  timestamp: 2026-12-12 09:27:52.757000
       info: {"average_depth":2.0,"average_overlaps":1.3333,"block_depth_histogram":{"00002":3},"constant_block_count":1,"max_depth":2,"p95_depth":2,"p99_depth":2,"total_block_count":3}
```

Read individual metrics:

```sql
SELECT info:total_block_count::INT AS total_block_count,
       info:average_depth::FLOAT AS average_depth
FROM CLUSTERING_INFORMATION('default','mytable');

┌───────────────────┬───────────────┐
│ total_block_count │ average_depth │
├───────────────────┼───────────────┤
│                 3 │           2.0 │
└───────────────────┴───────────────┘
```

Check a table without a cluster key against column `a`:

```sql
SELECT cluster_key, info:average_depth::FLOAT AS average_depth
FROM CLUSTERING_INFORMATION('default','mytable_no_key','a');
```

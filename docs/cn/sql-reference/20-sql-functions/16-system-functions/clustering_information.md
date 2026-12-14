---
title: CLUSTERING_INFORMATION
---

返回表的聚类信息。

## 语法

```sql
CLUSTERING_INFORMATION('<数据库名>', '<表名>' [, '<聚类键>'])
```

`<聚类键>` 可选，用于按另一个聚类键检查表。表没有聚类键时，必须指定。

## 输出

| 列            | 描述                                     |
|---------------|------------------------------------------|
| `cluster_key` | 聚类键。                                 |
| `type`        | 聚类类型：`linear` 或 `hilbert`。        |
| `timestamp`   | 表快照的时间。                           |
| `info`        | 聚类指标，VARIANT 类型，见下表。         |

`info` 中的指标：

| 指标                     | 描述                                           |
|--------------------------|------------------------------------------------|
| `total_block_count`      | 块的数量。                                     |
| `constant_block_count`   | 只包含一个聚类键值的块的数量。                 |
| `average_overlaps`       | 平均每个块与多少个块重叠。越低越好。           |
| `average_depth`          | 块的平均重叠深度。越低越好。                   |
| `max_depth`              | 最大重叠深度。                                 |
| `p95_depth`、`p99_depth` | 重叠深度的 95 分位数和 99 分位数。             |
| `block_depth_histogram`  | 每个深度的块数量。低深度的块越多越好。         |

`hilbert` 聚类键只返回 `total_block_count`、`constant_block_count`、`average_overlaps` 和 `max_depth`。

读取单个指标用 `info:<指标>`，例如 `info:average_depth::FLOAT`。

## 示例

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

读取单个指标：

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

按列 `a` 检查一张没有聚类键的表：

```sql
SELECT cluster_key, info:average_depth::FLOAT AS average_depth
FROM CLUSTERING_INFORMATION('default','mytable_no_key','a');
```

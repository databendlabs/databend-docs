---
title: RECLUSTER TABLE
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

按表的 Cluster Key 重新组织存储数据块，降低数据块键域重叠度（Overlap Depth）以提升查询裁剪效率。关于何时定义与维护 Cluster Key，请参见 [Cluster Key 指南](/guides/query/acceleration/cluster-key)与 [Cluster Key DDL](index.md#re-clustering-table)。

## 语法 {/* #optimize-recluster */}

推荐使用统一的 [`OPTIMIZE TABLE`](../01-table/60-optimize-table.md#recluster-syntax) 语法（原有的 `ALTER TABLE ... RECLUSTER` 继续作为兼容别名保留）：

```sql
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]

-- 兼容别名
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]
```

| 选项 | 说明 |
|------|------|
| `FINAL` | 持续执行多轮重聚簇直至目标数据完全聚簇收敛，而非只执行单轮整理。 |
| `WHERE <condition>` | 仅对满足条件的数据块执行重聚簇（仅支持普通表，物化视图不支持 `WHERE`）。 |
| `LIMIT <segment_count>` | 限制单轮纳入整理的最新 Segment 数量（默认值为 `max_threads * 4`）。 |

## 使用说明

- **分布式执行**：在集群模式下，Databend 会自动跨 Query 节点并行调度重聚簇，并在合并数据块时复用兼容的倒排索引。
- **避免并发 DML**：执行 `RECLUSTER`（尤其是耗时长、计算密集的 `RECLUSTER FINAL`）期间，请勿对同一张表并发执行 `INSERT`、`UPDATE`、`DELETE` 或 `MERGE`。
- **物化视图**：使用不带 `WHERE` 的 `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL]`，详见[物化视图](../05-view/materialized-view.md#optimize-mv-recluster)。
- **`IF EXISTS` 兼容子句**：在 `ALTER TABLE IF EXISTS ... RECLUSTER` 中保留语法兼容，但执行维护前仍请先确认目标表存在。

## 示例

```sql
CREATE TABLE t (a INT, b INT) CLUSTER BY (a + 1);

INSERT INTO t VALUES (1, 1), (3, 3);
INSERT INTO t VALUES (2, 2), (5, 5);
INSERT INTO t VALUES (4, 4);

-- 查看重聚簇前的数据块重叠深度
SELECT cluster_key, type, info
FROM clustering_information('default', 't')\G
*************************** 1. row ***************************
cluster_key: (a + 1)
       type: linear
       info: {"average_depth":2.0,"average_overlaps":1.3333,"block_depth_histogram":{"00002":3},"constant_block_count":1,"max_depth":2,"p95_depth":2,"p99_depth":2,"total_block_count":3}

-- 对满足条件的数据块持续重聚簇直至收敛
OPTIMIZE TABLE t RECLUSTER FINAL WHERE a != 4;

SELECT cluster_key, type, info
FROM clustering_information('default', 't')\G
*************************** 1. row ***************************
cluster_key: (a + 1)
       type: linear
       info: {"average_depth":2.0,"average_overlaps":1.0,"block_depth_histogram":{"00002":2},"constant_block_count":1,"max_depth":2,"p95_depth":2,"p99_depth":2,"total_block_count":2}
```

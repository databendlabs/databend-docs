---
title: OPTIMIZE TABLE
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`OPTIMIZE TABLE` 用于重组 Fuse 表或物化视图的底层物理存储——合并碎片化的 Segment 元数据、合并细碎的 Parquet 数据块，或按 Cluster Key 重新聚簇——从而在高频写入、更新或删除后保持高效的扫描与裁剪性能。

`OPTIMIZE TABLE` 会生成新快照并保留历史文件以支持 Time Travel；待历史快照超过保留期后，运行 [`VACUUM ALL`](02-vacuum-all.md) 即可回收对象存储空间。

## 语法

```sql
-- 1. 仅合并碎片化的 Segment 元数据文件（不重写 Parquet 数据块）
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  COMPACT SEGMENT [ LIMIT <segment_count> ]

-- 2. 合并细碎的 Parquet 数据块与 Segment（定义了 Cluster Key 时会同步重聚簇）
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  COMPACT [ LIMIT <segment_count> ]

-- 3. 按 Cluster Key 重新组织表或物化视图的数据块
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<target_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]
```

在多节点集群中，Databend 会自动将 Block Compaction 与 Re-clustering 调度到多个 Query 节点并行执行。

## 维护操作说明

### 1. Segment 元数据合并（`COMPACT SEGMENT`） {/* #segment-compaction */}

Fuse 引擎每个 Segment 最多管理 `1,000` 个 Parquet 数据块（理想满块未压缩约 `100 MiB` 或 `1,000,000` 行）。高频小批次写入会产生大量只包含几个数据块的 Segment，增加元数据读取开销。

`COMPACT SEGMENT` 仅合并 Segment 元数据文件，不重写 Parquet 数据块：

- **触发时机**：[`FUSE_SNAPSHOT`](../../20-sql-functions/16-system-functions/fuse_snapshot.md) 中 `block_count / segment_count < 100`。
- **`LIMIT <segment_count>`**：仅检查最新的 `<segment_count>` 个 Segment；建议定期省略 `LIMIT` 运行一次以合并早期碎片。

```sql
-- 诊断 Segment 碎片程度
SELECT
  block_count,
  segment_count,
  IF(block_count / segment_count < 100, 'Run COMPACT SEGMENT', 'Healthy') AS advice
FROM fuse_snapshot('default', 'events')
LIMIT 1;

-- 合并最新 50 个 Segment，或省略 LIMIT 合并全部碎片 Segment
OPTIMIZE TABLE default.events COMPACT SEGMENT LIMIT 50;
OPTIMIZE TABLE default.events COMPACT SEGMENT;
```

### 2. 数据块合并（`COMPACT`） {/* #block-compaction */}

当流式写入、更新或删除产生大量小 Parquet 数据块（单块平均未压缩大小明显低于 `50 MiB`）时执行 `COMPACT`。若 Segment 与数据块同时碎片化，建议先执行 `COMPACT SEGMENT`，再执行 `COMPACT`。

- **触发时机**：`FUSE_SNAPSHOT` 中 `bytes_uncompressed / block_count < 50 MiB`。
- **`LIMIT <segment_count>`**：将合并范围限制在最新 `<segment_count>` 个 Segment 内。若表配置了 Cluster Key，合并时会自动重聚簇。

```sql
-- 诊断小数据块碎片程度
SELECT
  block_count,
  humanize_size(bytes_uncompressed / block_count) AS avg_uncompressed_block,
  IF(bytes_uncompressed / block_count / 1024 / 1024 < 50, 'Run COMPACT', 'Healthy') AS advice
FROM fuse_snapshot('default', 'events')
LIMIT 1;

-- 合并数据块后回收已过保留期的历史文件
OPTIMIZE TABLE default.events COMPACT;
VACUUM ALL;
```

### 3. 数据重聚簇（`RECLUSTER`） {/* #recluster-syntax */}

对于配置了 [Cluster Key](/guides/query/acceleration/cluster-key) 的表或物化视图，当增量写入导致数据块键域重叠度升高、分区/块裁剪变差时执行 `RECLUSTER`。合并数据块时会自动复用兼容的倒排索引。

| 选项 | 说明 |
|------|------|
| `FINAL` | 持续执行多轮重聚簇直至目标数据完全收敛，而非执行单轮后停止。 |
| `WHERE <condition>` | 仅对满足条件的数据块执行重聚簇（仅支持普通表，物化视图不支持 `WHERE`）。 |
| `LIMIT <segment_count>` | 限制单轮纳入整理的最新 Segment 数量（默认值为 `max_threads * 4`）。 |

:::note
- 执行 `RECLUSTER`（尤其是 `RECLUSTER FINAL`）期间，请避免对同一张表并发执行 `INSERT`、`UPDATE`、`DELETE` 或 `MERGE`。
- 物化视图支持不带 `WHERE` 的 `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL] [LIMIT <n>]`（企业版）。重聚簇只重组底层物理块，不替代 `REFRESH MATERIALIZED VIEW`。
:::

```sql
-- 通过 clustering_information 查看重叠深度（线性聚簇 average_depth < 2.0 代表聚簇良好）
SELECT cluster_key, type, info
FROM clustering_information('default', 'orders');

-- 仅重聚簇近期时间窗口，或使用 FINAL 持续整理至完全收敛
OPTIMIZE TABLE default.orders RECLUSTER WHERE order_date >= '2026-01-01' LIMIT 500;
OPTIMIZE TABLE default.orders RECLUSTER FINAL;
```

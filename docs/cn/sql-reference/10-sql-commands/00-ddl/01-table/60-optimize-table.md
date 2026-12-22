---
title: OPTIMIZE TABLE
sidebar_position: 8
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`OPTIMIZE TABLE` 用于合并细碎的 Segment 元数据与 Parquet 数据块，或按 Cluster Key 重新聚簇数据，从而在高频写入、更新或删除后保持高效的扫描与裁剪性能。

合并与重聚簇会生成新快照并保留历史文件以支持 Time Travel；待历史快照超过保留期后，可运行 [`VACUUM TABLE`](../../50-administration-cmds/09-vacuum-table.md) 回收对象存储空间。

## 语法总览

```sql
-- 1. 仅合并细碎的 Segment 元数据文件（不重写 Parquet 数据块）
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name> COMPACT SEGMENT [ LIMIT <segment_count> ]

-- 2. 合并细碎的 Parquet 数据块与 Segment（定义了 Cluster Key 时会自动重聚簇）
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name> COMPACT [ LIMIT <segment_count> ]

-- 3. 按 Cluster Key 重新组织表或物化视图的数据块
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name> RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]
```

在多节点集群中，Databend 会自动将 Block Compaction 与 Re-clustering 调度到多个 Query 节点并行执行。

## 选择维护模式

### Segment 合并 {/* #segment-compaction */}

Fuse 引擎每个 Segment 最多管理 `1,000` 个 Parquet 数据块（理想单块未压缩约 `100 MiB` 或 `1,000,000` 行）。高频小批次提交会产生大量仅包含少量数据块的 Segment，增加查询读取元数据的开销。

`COMPACT SEGMENT` 仅合并 Segment 元数据文件，不重写底层 Parquet 数据块：

- **诊断方式**：当 `block_count / segment_count < 100` 时建议执行 `COMPACT SEGMENT`：
  ```sql
  SELECT
    block_count,
    segment_count,
    IF(block_count / segment_count < 100, 'Run COMPACT SEGMENT', 'Healthy') AS advice
  FROM fuse_snapshot('your_database', 'your_table')
  LIMIT 1;
  ```
- **`LIMIT <segment_count>`**：仅检查最新的 `<segment_count>` 个输入 Segment；建议定期不带 `LIMIT` 运行以合并早期遗留碎片。

```sql
-- 仅合并最新的 50 个 Segment
OPTIMIZE TABLE default.my_database.my_table COMPACT SEGMENT LIMIT 50;

-- 合并当前快照中所有碎片化的 Segment
OPTIMIZE TABLE my_database.my_table COMPACT SEGMENT;
```

### 数据块合并（Block Compaction） {/* #block-compaction */}

当流式写入、更新或删除留下大量小数据块（单块平均未压缩大小明显低于 `50 MiB`）时执行 `COMPACT`。若 Segment 与数据块同时碎片化，建议先执行 `COMPACT SEGMENT`，再执行 `COMPACT`。

- **诊断方式**：
  ```sql
  SELECT
    block_count,
    humanize_size(bytes_uncompressed / block_count) AS avg_uncompressed_block,
    IF(bytes_uncompressed / block_count / 1024 / 1024 < 50, 'Run COMPACT', 'Healthy') AS advice
  FROM fuse_snapshot('your_database', 'your_table')
  LIMIT 1;
  ```
- **`LIMIT <segment_count>`**：将合并范围限制在最新的 `<segment_count>` 个 Segment 内。若表配置了 Cluster Key，合并后会同步执行重聚簇。

```sql
-- 合并最新 50 个 Segment 内的小数据块
OPTIMIZE TABLE my_database.my_table COMPACT LIMIT 50;

-- 全表合并后清理已过保留期的历史文件
OPTIMIZE TABLE my_database.my_table COMPACT;
VACUUM TABLE my_database.my_table;
```

### 使用 OPTIMIZE TABLE 重聚簇 {/* #recluster-syntax */}

使用 `OPTIMIZE TABLE ... RECLUSTER` 按目标表或物化视图的 Cluster Key 重新排序并组织数据块：

```sql
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ];
```

- **`FINAL`**：持续执行多轮重聚簇直至目标数据完全收敛，而非执行单轮后停止。
- **`WHERE <condition>`**：仅对普通表中满足条件的数据块进行重聚簇。
- **物化视图**：支持不带 `WHERE` 的 `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL]`（需企业版许可），详见[物化视图](../05-view/materialized-view.md#optimize-mv-recluster)。
- **兼容别名**：旧脚本中的 `ALTER TABLE ... RECLUSTER` 与 `ALTER MATERIALIZED VIEW ... RECLUSTER` 仍保持兼容。有关聚簇度诊断（`clustering_information`），详见 [RECLUSTER TABLE](../06-clusterkey/dml-recluster-table.md)。

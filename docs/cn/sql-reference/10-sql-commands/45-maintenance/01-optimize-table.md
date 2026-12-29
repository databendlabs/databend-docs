---
title: OPTIMIZE TABLE
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

`OPTIMIZE TABLE` 在线维护 Fuse 表的物理布局与派生加速结构，执行期间不阻塞并发写入。

`OPTIMIZE TABLE` 会生成新快照并保留历史文件以支持历史快照与恢复（Time Travel）；待历史快照超过保留期后，运行 [`VACUUM ALL`](02-vacuum-all.md) 即可回收对象存储空间。

## 语法

```sql
-- 1. 推荐：自动一站式维护（COMPACT -> 若有聚簇键则 RECLUSTER -> 单遍 REFRESH）
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>

-- 2. 单遍扫描回填缺失的 STORED 列、二级索引与虚拟列（不重写底层数据块）
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  REFRESH [ WHERE <condition> ] [ LIMIT <segment_count> ]

-- 3. 批量回填指定数据库（或当前目录）下所有表的派生数据
OPTIMIZE TABLES [ FROM [ <catalog>. ]<database> ]
  REFRESH [ LIMIT <segment_count> ]

-- 4. 按固定顺序（COMPACT -> RECLUSTER -> REFRESH）执行指定的一个或多个阶段
OPTIMIZE TABLE [ <catalog>. ][ <database>. ]<table_name>
  <action> [ , <action> ... ]
```

其中 `<action>` 支持：

- `COMPACT [ SEGMENT ] [ LIMIT <segment_count> ]`
- `RECLUSTER [ FINAL ] [ WHERE <condition> ] [ LIMIT <segment_count> ]`
- `REFRESH [ INDEX [ (<index_name>, ...) ] | STORED COLUMN [ (<col_name>, ...) ] | VIRTUAL COLUMN [ OVERWRITE ] ] [ WHERE <condition> ] [ LIMIT <segment_count> ]`

## 默认 `OPTIMIZE TABLE` 具体执行内容

不指定子动作直接执行 `OPTIMIZE TABLE [<db>.]<table>` 时，系统按固定顺序自动编排最多 3 个阶段；每个阶段独立提交快照并返回一行执行报告：

| 顺序 | 阶段 | 具体执行操作与行为 | 触发条件 |
|------|------|--------------------|----------|
| **1** | `COMPACT` | 合并小 Parquet 数据块与碎片 Segment，清理 [TTL 过期行](../00-ddl/01-table/90-alter-table.md#row-level-ttl)，并在重写块时内联构建所有同步/异步二级索引与 `VARIANT` 虚拟列 | 始终检查（无需合并时返回 `CLEAN`） |
| **2** | `RECLUSTER` | 按 [`CLUSTER BY`](/guides/query/acceleration/cluster-key) 对重叠数据块执行 1 轮重排序（非 `FINAL`），清理 TTL 过期行并内联构建所有索引与虚拟列 | 仅当表定义了 `CLUSTER BY` 时执行 |
| **3** | `REFRESH` | 对前两步未重写的存量数据块做单遍扫描，一次性补齐缺失的 `STORED` 存储计算列、二级索引（`INVERTED`、`NGRAM`、`VECTOR`、`SPATIAL`）与 `VARIANT` 虚拟列，不重写原数据块 | 始终检查（无缺失时返回 `CLEAN`） |

## 示例与返回结果

```sql
-- 1. 推荐常规维护（自动依次执行 COMPACT -> 若有聚簇键则 1 轮 RECLUSTER -> 单遍 REFRESH）
OPTIMIZE TABLE default.orders;
```

返回结果示例：

```text
+----------+--------+-----------+--------+---------------+--------------+------------------+----------------------+------------+---------------+-------------+-------+
| database | table  | action    | status | blocks_before | blocks_after | refreshed_blocks | components           | read_bytes | written_bytes | duration_ms | error |
+----------+--------+-----------+--------+---------------+--------------+------------------+----------------------+------------+---------------+-------------+-------+
| default  | orders | COMPACT   | DONE   |            42 |           25 |                0 | -                    |   83886080 |      79691776 |        1420 | NULL  |
| default  | orders | RECLUSTER | DONE   |            25 |           24 |                0 | -                    |  268435456 |     262144000 |        4850 | NULL  |
| default  | orders | REFRESH   | DONE   |            24 |           24 |                8 | stored+index+virtual |  134217728 |      41943040 |        2110 | NULL  |
+----------+--------+-----------+--------+---------------+--------------+------------------+----------------------+------------+---------------+-------------+-------+
```

其中 `status` 可能返回 `DONE`（已完成）、`CLEAN`（无需处理）、`PARTIAL_LIMIT`（达到 `LIMIT` 仍有剩余块）、`SKIPPED_BUSY` 或 `FAILED`。在多节点计算集群中，任务会自动分发到多个 Query 节点并行执行。

```sql
-- 2. 深度重聚簇完全收敛（多轮 RECLUSTER FINAL）+ 派生数据刷新
OPTIMIZE TABLE default.orders COMPACT, RECLUSTER FINAL, REFRESH;

-- 3. 为存量表新增 STORED 列或索引后，单遍扫描完成历史数据回填
OPTIMIZE TABLE default.products REFRESH;

-- 4. 预览计划执行的维护阶段（不修改数据）
EXPLAIN OPTIMIZE TABLE default.orders;
```

## 定向阶段参数

仅在需要将维护范围限制到特定阶段、时间窗口或最新 Segment 数量时指定子动作。

### 数据块与元数据合并（`COMPACT`） {/* #block-compaction */}

{/* #segment-compaction */}

- `COMPACT [ LIMIT <segment_count> ]`：合并细碎的 Parquet 数据块与 Segment，同时自动构建所有同步与异步索引及虚拟列。
- `COMPACT SEGMENT [ LIMIT <segment_count> ]`：仅合并碎片化的 Segment 元数据文件，不重写 Parquet 数据块（适用于高频微批提交导致 [`FUSE_SNAPSHOT`](../../20-sql-functions/16-system-functions/fuse_snapshot.md) 中 `block_count / segment_count < 100` 的场景）。

```sql
OPTIMIZE TABLE default.events COMPACT LIMIT 100;
OPTIMIZE TABLE default.events COMPACT SEGMENT;
```

### 数据重聚簇（`RECLUSTER`） {/* #recluster-syntax */}

当配置了 [Cluster Key](/guides/query/acceleration/cluster-key) 的表或物化视图在 [`CLUSTERING_INFORMATION`](../../20-sql-functions/16-system-functions/clustering_information.md) 中的 `average_depth` 高于 `2.0` 时，重整重叠的数据块。

| 选项 | 说明 |
|------|------|
| `FINAL` | 持续执行多轮重聚簇直至目标数据完全收敛，而非执行单轮后停止。 |
| `WHERE <condition>` | 仅对满足条件的数据块执行重聚簇（仅支持普通表，物化视图不支持 `WHERE`）。 |
| `LIMIT <segment_count>` | 限制单轮检查的最新 Segment 数量（默认值为 `max_threads * 4`）。 |

```sql
-- 仅重聚簇近期时间窗口，或使用 FINAL 持续整理至完全收敛
OPTIMIZE TABLE default.orders RECLUSTER WHERE order_date >= '2026-01-01' LIMIT 500;
OPTIMIZE TABLE default.orders RECLUSTER FINAL;
```

<DetailsWrap>

<details>
<summary>物化视图与 TTL 自动清理说明</summary>

- **物化视图**：支持不带 `WHERE` 的 `OPTIMIZE TABLE <mv_name> RECLUSTER [FINAL] [LIMIT <n>]`（企业版）。重聚簇仅重组物理数据块，不替代 `REFRESH MATERIALIZED VIEW`。
- **自动清理 TTL 过期数据**：对定义了 [`TTL`](../00-ddl/01-table/90-alter-table.md#row-level-ttl) 的表，`COMPACT` 与 `RECLUSTER` 会自动丢弃已过期的数据行（`RECLUSTER WHERE` 与显式事务内跳过）。如需在当前会话关闭该行为，可执行 `SET enable_maintenance_ttl = 0`。

</details>

</DetailsWrap>

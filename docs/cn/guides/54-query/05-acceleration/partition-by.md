---
title: 表分区（Partition By）
sidebar_label: 表分区
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

`PARTITION BY` 将 Fuse 表按分区表达式物理隔离为独立分区，使查询直接定位到目标时间窗口、业务维度或哈希分桶。

## 适用场景

- **按周期查询的日志、事件与账单流水表**：按天或按月分区（`DATE_TRUNC(day, event_time)`），让近期报表与时间范围分析只扫描目标周期分区。
- **多租户、区域隔离或高基数实体点查**：对固定枚举维度直接按列分区（如 `region`、`tier`），对高基数用户或租户 ID 使用哈希分桶（`BUCKET(32, customer_id)`）兼顾精准裁剪与均衡文件大小。
- **高并发乱序数据导入**：配合 `WRITE_DISTRIBUTION_MODE = 'hash'`，在并发写入时自动按分区键归并成规整的数据块。
- **与聚簇键协同加速**：用 `PARTITION BY` 做周期隔离，再配合[`聚簇键`](00-cluster-key.md)在每个分区内按业务键排序裁剪。

## 快速上手

```sql
-- 1. 按天分区，并在每日分区内按 (tenant_id, event_time) 聚簇
CREATE TABLE events (
  event_id   BIGINT,
  tenant_id  BIGINT,
  event_time TIMESTAMP,
  event_type STRING
)
PARTITION BY (DATE_TRUNC(day, event_time))
CLUSTER BY (tenant_id, event_time);

INSERT INTO events VALUES
  (1, 10, '2026-07-08 10:00:00', 'login'),
  (2, 10, '2026-07-08 18:30:00', 'purchase'),
  (3, 20, '2026-07-09 09:15:00', 'logout');

-- 2. 通过 EXPLAIN 验证分区裁剪（`partitions total: 2` -> `partitions scanned: 1`）
EXPLAIN
SELECT * FROM events
WHERE event_time >= TIMESTAMP '2026-07-08'
  AND event_time <  TIMESTAMP '2026-07-09';
```

## 分区方式

| 方式 | 语法示例 | 适用场景 |
|------|----------|----------|
| **时间分区** | `PARTITION BY (DATE_TRUNC(day, event_time))` | 按天或按月检索的高吞吐事件流与日志表 |
| **原值分区** | `PARTITION BY (region)` | 区域、国家、等级等取值有限且稳定的业务维度 |
| **哈希分桶（`BUCKET`）** | `PARTITION BY (BUCKET(32, customer_id))` | 整型、字符串、日期或时间戳高基数等值过滤（[`BUCKET()`](/sql/sql-functions/hash-functions/bucket) 桶数 `1..4294967295`） |
| **组合分区** | `PARTITION BY (DATE_TRUNC(month, event_time), BUCKET(16, tenant_id))` | 多维隔离；每个分区表达式引用**单一**源列 |

分区表达式须为确定性内置表达式（不含会话上下文函数、UDF 或未显式指定空值顺序的 `array_sort()`）。被分区键引用的列不支持直接删除或改类型；重命名列会自动同步分区定义。详见[持久化表达式限制](/sql/sql-commands/ddl/table/ddl-create-table#persisted-expression-restrictions)。

## 哈希分布式写入 {/* #hash-distributed-writes */}

<FunctionDescription description="Introduced or updated: v1.2.952"/>

对于并发或乱序写入（支持 `INSERT`、`REPLACE INTO`、`INSERT ALL` / `INSERT FIRST`、`MERGE INTO`），开启 `WRITE_DISTRIBUTION_MODE = 'hash'`（或在 `INSERT ... SELECT` 中按分区表达式 `ORDER BY`），可在落盘前自动按分区键归并数据：

```sql
CREATE TABLE customer_events (
  customer_id BIGINT,
  event_time  TIMESTAMP,
  payload     VARIANT
)
PARTITION BY (BUCKET(32, customer_id))
WRITE_DISTRIBUTION_MODE = 'hash';
```

## 存量表分区维护

### 为已有表添加或更换分区键 {/* #add-partition-key-to-existing-table */}

`ALTER TABLE ... PARTITION BY` 仅更新表元数据并作用于后续新写入。若表中已有存量数据，按新分区键排序执行一次 `INSERT OVERWRITE` 即可将历史数据按分区重分布（在存量行上执行 `UPDATE`、`DELETE` 或 `MERGE INTO` 前须完成该步骤）：

```sql
-- 更换分区键时先 DROP PARTITION KEY，再绑定新键并排序重写
ALTER TABLE events DROP PARTITION KEY;
ALTER TABLE events PARTITION BY (DATE_TRUNC(month, event_time));
INSERT OVERWRITE events SELECT * FROM events ORDER BY DATE_TRUNC(month, event_time);
```

### 更新行的分区键值 {/* #updating-the-partition-key-value-of-a-row */}

`UPDATE` 与 `MERGE INTO` 支持直接修改行的分区键值，Databend 会自动将该行迁移至对应的目标分区。

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE TABLE ... PARTITION BY`](/sql/sql-commands/ddl/table/ddl-create-table) | 创建分区 Fuse 表（可配合 `WRITE_DISTRIBUTION_MODE = 'hash'`） |
| [`ALTER TABLE ... PARTITION BY`](/sql/sql-commands/ddl/table/alter-table) | 为表添加分区键定义 |
| [`ALTER TABLE ... DROP PARTITION KEY`](/sql/sql-commands/ddl/table/alter-table) | 移除分区定义并将 `WRITE_DISTRIBUTION_MODE` 重置为 `'none'` |
| [`BUCKET()`](/sql/sql-functions/hash-functions/bucket) | 将高基数键映射为固定数量的哈希分桶 |

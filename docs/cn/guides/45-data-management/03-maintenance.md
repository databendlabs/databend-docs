---
title: 存储维护
sidebar_label: 存储维护
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

Databend 在对象存储上采用不可变 Parquet 快照架构，并在常规批量导入（`COPY INTO`、`REPLACE INTO`）时自动合并文件。日常运维只需两个命令：每天定时执行一次 **`VACUUM ALL`** 回收过期空间，单表变慢或新增索引时按需执行一次 **`OPTIMIZE TABLE`**。

## 1. 回收过期存储空间（`VACUUM ALL`） {/* #vacuum */}

数据更新、合并及 `DROP TABLE` 默认保留 `1` 天的历史文件（`data_retention_time_in_days = 1`），用于支持历史快照与恢复（Time Travel）及 `UNDROP`。执行 [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all)（企业版）即可一次性清理全租户已过期的历史快照、已删除库表与临时落盘文件：

```sql
-- 手动一键清理
VACUUM ALL;

-- 推荐：创建定时任务在每日凌晨低峰期自动清理
CREATE TASK IF NOT EXISTS daily_vacuum
  WAREHOUSE = 'default'
  SCHEDULE = USING CRON '0 0 3 * * *' 'UTC'
AS
  VACUUM ALL;

ALTER TASK daily_vacuum RESUME;
```

## 2. 按需整理表数据（`OPTIMIZE TABLE`）

绝大多数表无需手动整理。当高频小批次写入导致单表查询变慢，或为存量表在线新增了索引 / `STORED` 计算列时，执行 [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table)（在线执行，不阻塞并发写入）：

```sql
-- 推荐：按顺序自动执行以下 3 个阶段（各阶段独立提交，并按阶段返回汇总结果行）：
--   1. COMPACT   ：合并小 Parquet 数据块与碎片 Segment（定义了 TTL 时同步清理过期行）
--   2. RECLUSTER ：重整重叠数据块 1 轮（仅在表定义了 CLUSTER BY 时执行，非 FINAL）
--   3. REFRESH   ：对剩余未重写的数据块单遍补齐缺失的 STORED 列、二级索引与 VARIANT 虚拟列
OPTIMIZE TABLE default.orders;

-- 仅单遍扫描回填新增的 STORED 列与索引，不重写底层数据块
OPTIMIZE TABLE default.orders REFRESH;
```

| 顺序 | 阶段 | `OPTIMIZE TABLE <table>` 具体执行内容 | 触发条件 |
|------|------|---------------------------------------|----------|
| **1** | `COMPACT` | 合并小 Parquet 数据块与碎片 Segment，清理 TTL 过期行，并在重写块时内联构建所有索引与虚拟列 | 始终检查（无需合并时返回 `CLEAN`） |
| **2** | `RECLUSTER` | 按聚簇键对重叠数据块执行 1 轮重排序（非 `FINAL`），清理 TTL 过期行并内联构建索引与虚拟列 | 仅当表定义了 `CLUSTER BY` 时执行 |
| **3** | `REFRESH` | 对前两步未重写的存量块做单遍扫描，一次性补齐缺失的 `STORED` 列、`INVERTED`/`NGRAM`/`VECTOR`/`SPATIAL` 索引及 `VARIANT` 虚拟列 | 始终检查（无缺失时返回 `CLEAN`） |

## 命令参考

- [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) — 保留期规则、快照标签保护与单表局部清理语法
- [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) — 返回结果字段、批量 `OPTIMIZE TABLES ... REFRESH` 与按阶段定向整理参数

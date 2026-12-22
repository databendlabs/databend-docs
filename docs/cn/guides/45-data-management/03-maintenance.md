---
title: 存储维护
sidebar_label: 存储维护
---

Databend 在对象存储上采用不可变 Parquet 快照架构，并在常规批量导入（`COPY INTO`、`REPLACE INTO`）时自动合并文件。日常运维只需掌握两个命令：每天定时跑一次 **`VACUUM ALL`** 回收过期空间，单表小写入过多变慢时按需跑一次 **`OPTIMIZE TABLE`**。

## 1. 回收过期存储空间（`VACUUM ALL`） {/* #vacuum */}

数据更新、合并及 `DROP TABLE` 默认会保留 `1` 天的历史文件（`data_retention_time_in_days = 1`），用于支持 Time Travel 与 `UNDROP`。只需一条 [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all)（企业版）即可一次性清理全租户已过期的历史快照、已删除库表与临时落盘文件：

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

## 2. 按需整理慢表（`OPTIMIZE TABLE`）

绝大多数表**不需要**手动整理。仅当某张高频增量写入的表查询变慢（`EXPLAIN ANALYZE` 扫描了过多小数据块）时，按场景对该表执行 [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table)：

- **高频小批次 `INSERT` / 流式写入产生了大量小文件**：
  ```sql
  OPTIMIZE TABLE default.events COMPACT;
  ```
- **配置了 [`CLUSTER BY`](/guides/query/acceleration/cluster-key) 的表在持续增量写入后块裁剪变差**：
  ```sql
  OPTIMIZE TABLE default.orders RECLUSTER;
  ```

## 命令参考

- [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) — 保留期规则、快照标签保护与单表局部清理语法
- [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) — `COMPACT`、`COMPACT SEGMENT` 与 `RECLUSTER [FINAL | WHERE | LIMIT]` 详细参数

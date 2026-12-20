---
title: 动态表（Dynamic Table）
sidebar_label: 动态表
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.945"/>

**Dynamic Table** 在创建时立即物化单表或多张 Fuse 表的关联与聚合结果，并在执行 [`REFRESH DYNAMIC TABLE`](/sql/sql-commands/ddl/dynamic-table/ddl-refresh-dynamic-table) 时原子重算全量数据。

## 1. 创建与刷新 Dynamic Table {/* #dynamic-tables */}

```sql
-- 1. 创建并立即物化多表关联聚合结果
CREATE OR REPLACE DYNAMIC TABLE customer_totals AS
SELECT
    c.customer_name,
    COUNT(*) AS order_cnt,
    SUM(o.amount) AS total_amount
FROM orders AS o
JOIN customers AS c ON o.customer_id = c.customer_id
GROUP BY c.customer_name;

-- 2. 应用直接查询固化后的动态表
SELECT * FROM customer_totals ORDER BY total_amount DESC;

-- 3. 上游入库后按需重算（也可放入下游 Task 定时执行）
REFRESH DYNAMIC TABLE customer_totals;
```

- **读取隔离**：在执行 `REFRESH DYNAMIC TABLE` 完成前，上游表变更不会影响动态表当前查询结果；即便刷新失败，读请求仍可无感知访问上一版快照。
- **修改定义**：如需调整查询逻辑，请重新执行 [`CREATE OR REPLACE DYNAMIC TABLE`](/sql/sql-commands/ddl/dynamic-table/ddl-create-dynamic-table)；动态表不支持直接执行 `INSERT` / `UPDATE` / `DELETE`。

## 2. Dynamic Table 与其他方案对比

| 方案 | 更新机制 | 多表关联 | 典型场景 |
|------|----------|----------|----------|
| **Dynamic Table** | 显式全量重算（`REFRESH DYNAMIC TABLE`） | 支持 | 批量入库后统一刷新的多表关联宽表与报表指标表 |
| **[Materialized View](/sql/sql-commands/ddl/view/materialized-view)** | 写入时自动增量维护 | 仅单张底表 | 需要每次写入立即可见的单表实时预聚合 |
| **[View](/sql/sql-commands/ddl/view/ddl-create-view)** | 查询时实时计算（不落盘） | 支持 | 轻量级 SQL 逻辑复用 |
| **[`Stream`](./01-streams.md) + [`Task`](./02-tasks.md)** | 增量 CDC 消费（`INSERT` / `MERGE`） | 支持 | 仅对新增/变更行做增量计算的大表流水线 |

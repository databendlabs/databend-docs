---
title: Stream 变更流
sidebar_label: Stream 变更流
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

[`STREAM`](/sql/sql-commands/ddl/stream/create-stream) 基于快照版本差异追踪 Fuse 表上已提交的行级变更（`INSERT`、`UPDATE`、`DELETE`），不额外复制底层 Parquet 存储文件，是构建仓内增量 ETL 的核心原语。

## 1. Stream 模式 {/* #how-stream-works */}

| 模式 | 参数 | 捕获范围 | 典型场景 |
|------|------|----------|----------|
| **仅追加模式**（默认） | `APPEND_ONLY = true` | 仅 `INSERT` 新增行 | Bronze 贴源原始表、日志事件流与 `COPY INTO` 批量入库表 |
| **标准模式** | `APPEND_ONLY = false` | `INSERT` + `UPDATE`（拆为 `DELETE` + `INSERT`）+ `DELETE` | 存在更新删除的业务同步表与缓慢变化维（SCD） |

Stream 在原表字段之外额外暴露 3 个隐藏元数据列：`change$action`（`'INSERT'` 或 `'DELETE'`）、`change$is_update`（属于 `UPDATE` 时为 `true`）与 `change$row_id`。

```sql
CREATE TABLE orders (order_id BIGINT, customer_id BIGINT, amount DOUBLE);

-- 标准模式：同时捕获 INSERT、UPDATE 与 DELETE
CREATE STREAM orders_stream ON TABLE orders APPEND_ONLY = false;

INSERT INTO orders VALUES (1, 101, 120.0), (2, 102, 80.0);
UPDATE orders SET amount = 150.0 WHERE order_id = 1;

-- 预览待消费增量（普通 SELECT 不会推进位点）
SELECT order_id, amount, change$action, change$is_update
FROM orders_stream
ORDER BY change$row_id;
```

## 2. 消费增量与多流增量关联

```sql
-- 方式 A：通过 INSERT 或 MERGE 消费写入下游表
INSERT INTO orders_archive
SELECT order_id, customer_id, amount FROM orders_stream;

-- 方式 B：在 SELECT（或多 Stream 增量 JOIN）中附加 WITH CONSUME 直接消费并推进位点
WITH
  o AS (SELECT customer_id, amount FROM orders_stream WITH CONSUME),
  c AS (SELECT customer_id, segment FROM customers_stream WITH CONSUME)
SELECT c.segment, SUM(o.amount) AS delta_revenue
FROM o JOIN c ON o.customer_id = c.customer_id
GROUP BY c.segment;
```

## 3. 消费机制与事务边界 {/* #consumption-and-no-op-dml */}

- **只读与消费区分**：不带 [`WITH CONSUME`](/sql/sql-commands/query-syntax/with-consume) 的普通 `SELECT` 仅预览数据，不推进位点。
- **空变更 DML 仍推进位点**：只要消费型 DML 执行成功，即便 `WHERE` 条件过滤掉所有行导致目标表未生成新快照，本次读取的 Stream 增量也会被提交为已消费。
- **事务原子性与并发**：自动提交模式下位点随语句一同提交；显式事务内，[`COMMIT`](/sql/sql-commands/ddl/transaction/commit) 持久化新位点，[`ROLLBACK`](/sql/sql-commands/ddl/transaction/rollback) 回滚保留原增量。同一 Stream 同一时刻仅允许一个并发消费者成功推进。
- **权限与安全策略**：创建、查询或消费 Stream 均需拥有基表的 `SELECT` 权限（首次开启变更追踪还需 `ALTER` 权限），且读取结果会强制应用基表的[动态数据脱敏](/guides/security/masking-policy)与[行级访问控制策略](/guides/security/row-access-policy)。

结合 [`Task`](./02-tasks.md)（`WHEN STREAM_STATUS('<db>.<stream>') = TRUE`）即可实现有数据变更才触发的全自动增量流水线。

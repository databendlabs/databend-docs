---
title: CREATE STORED COLUMN
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.979"/>

<EEFeature featureName='COMPUTED COLUMN'/>

在创建表时定义一个或多个 `STORED` 存储计算列。数据写入或更新时，Databend 会根据同行基础列自动计算表达式结果并物理持久化至 Parquet 数据块中，同时维护独立的列级 Zone Map 及可选 Bloom 索引统计信息。

如需在不重写存量数据的前提下为已有表新增 `STORED` 列，请参阅 [`ALTER STORED COLUMN`](alter-stored-column.md)。

## 语法

```sql
CREATE TABLE [ IF NOT EXISTS ] [ <database>. ]<table_name> (
  <base_col> <data_type>,
  ...,
  <stored_col> <data_type> AS ( <expr> ) STORED
  -- 或：<stored_col> <data_type> GENERATED ALWAYS AS ( <expr> ) STORED
)
```

## 表达式与使用规则

- `<expr>` 必须是仅引用同表基础列的确定性内置标量表达式（不支持子查询、聚合/窗口函数、UDF，以及 `current_database()`、`timezone()` 等会话上下文函数；`array_sort()` 须显式指定空值顺序，如 `array_sort(a, 'asc', 'nulls last')`）。详见[持久化表达式限制](../01-table/10-ddl-create-table.md#persisted-expression-restrictions)。
- 不允许对 `STORED` 列直接执行 `INSERT` 或 `UPDATE` 赋值；当依赖的基础列更新时，`STORED` 列会自动重新计算。
- `STORED` 列可直接用于 `CLUSTER BY`、`PARTITION BY`、`BLOOM_INDEX_COLUMNS` 以及二级索引（`INVERTED`、`NGRAM`、`VECTOR`、`SPATIAL`）。

## 透明表达式改写 {/* #transparent-expression-rewrite */}

当 `enable_stored_column_rewrite = 1`（默认开启）且表上的 `STORED` 列已完成全块物化时，Databend 会将 `SELECT`、`WHERE`、`GROUP BY`、`HAVING`、`ORDER BY`、`JOIN` 及 `COUNT(<expr>)` 中匹配的确定性表达式透明改写为直接读取该 `STORED` 列，无需修改业务 SQL：

- **支持改写的表达式**：算术与字符串表达式（`price * quantity`、`concat(a, b)`）、`VARIANT` 路径提取（`payload['user']['tier']::VARCHAR`、`get_path(payload, 'user.tier')::VARCHAR`）、深层 `VARIANT` 前缀路径（如通过 `STORED` 列 `item['nested']` 路由 `item['nested']['a']`）以及 `ARRAY` Lambda 过滤表达式。
- **裁剪与可观测性**：改写后自动跳过读取未使用的源列或原始 `VARIANT` 列，并复用 Zone Map、Bloom 索引与 Prewhere 裁剪。`EXPLAIN` 会在 `TableScan` 下显示 `stored columns: [...]`；当原始 `VARIANT` 读取占扫描字节 `>= 50%` 时，`EXPLAIN ANALYZE` 会输出优化建议。

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `CREATE` | Database | 创建包含 `STORED` 计算列的表。 |

## 示例

```sql
CREATE TABLE orders (
  order_id BIGINT,
  price DECIMAL(18, 2),
  quantity INT,
  shipping VARIANT,
  gmv DECIMAL(18, 2) AS (price * quantity) STORED,
  logistic_type VARCHAR AS (TRY_CAST(shipping['LOGISTIC_TYPE']::VARCHAR AS VARCHAR)) STORED
) BLOOM_INDEX_COLUMNS = 'logistic_type';

INSERT INTO orders (order_id, price, quantity, shipping) VALUES
  (101, 29.90, 2, '{"LOGISTIC_TYPE": "fulfillment", "CARRIER": "express"}');

-- 自动将 WHERE 条件与投影改写至 `logistic_type` 和 `gmv`，并利用 Bloom 索引裁剪
EXPLAIN
SELECT order_id, price * quantity
FROM orders
WHERE TRY_CAST(shipping['LOGISTIC_TYPE']::VARCHAR AS VARCHAR) = 'fulfillment';
```

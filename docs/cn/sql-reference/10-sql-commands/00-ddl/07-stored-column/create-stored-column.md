---
title: CREATE STORED COLUMN
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

在建表时定义一个或多个 `STORED` 存储计算列。数据写入或更新时，系统会根据同行其他列自动算出结果并按列持久化存储，同时维护列级 Zone Map 及可选的 Bloom 索引统计信息。

如需在不重写存量数据的前提下为已有表新增 `STORED` 列，请参阅 [`ALTER STORED COLUMN`](alter-stored-column.md)。

## 语法

```sql
CREATE TABLE [ IF NOT EXISTS ] [ <database>. ]<table_name> (
  <base_col> <data_type>,
  ...,
  <stored_col> <data_type> [ NOT NULL | NULL ] AS ( <expr> ) STORED
  -- 或：<stored_col> <data_type> [ NOT NULL | NULL ] GENERATED ALWAYS AS ( <expr> ) STORED
)
```

## 表达式与使用规则

- `<expr>` 必须是仅引用同表基础列的确定性内置标量表达式（不支持子查询、聚合/窗口函数、自定义函数，以及 `current_database()`、`timezone()` 等会话相关函数；`array_sort()` 须显式指定空值顺序，如 `array_sort(a, 'asc', 'nulls last')`）。详见[持久化表达式限制](../01-table/10-ddl-create-table.md#persisted-expression-restrictions)。
- 与普通列相同，计算列未声明 `NOT NULL` 时默认允许为空（例如可直接定义 `BOOLEAN AS (payload['id'] IS NOT NULL) STORED`）。
- 不能在 `INSERT` 或 `UPDATE` 中直接给 `STORED` 列赋值；当所依赖的基础列发生变化时，系统会自动更新该列。
- `STORED` 列可用于 `CLUSTER BY`、`PARTITION BY`、`BLOOM_INDEX_COLUMNS` 及各类二级索引（`INVERTED`、`NGRAM`、`VECTOR`、`SPATIAL`）；`VIRTUAL` 计算列不支持创建索引。

## 透明表达式改写 {/* #transparent-expression-rewrite */}

表上的 `STORED` 列完成数据回填后，查询 `SELECT`、`WHERE`、`GROUP BY`、`HAVING`、`ORDER BY`、`JOIN`、`COUNT(<expr>)` 与 `MATCH(<expr>, ...)` 中的同义表达式会自动改读该 `STORED` 列，无需修改业务 SQL：

- **支持改写的表达式**：算术、布尔与字符串运算（如 `price * quantity`、`LOWER(sku)`、`payload['id'] IS NOT NULL`）、`VARIANT` 路径与前缀提取（如 `payload['user']['tier']::VARCHAR`、`item['nested']['a']`）、固定格式的日期及带时区偏移的时间解析（如 `TRY_TO_DATE(col, '%Y-%m-%d')`、`TRY_TO_TIMESTAMP(col, '%Y-%m-%dT%H:%M:%S%z')`）、`ARRAY` Lambda 过滤，以及全文检索 [`MATCH(<expr>, '...')`](/sql/sql-functions/search-functions/match)。
- **索引裁剪与执行计划**：改写后不再扫描未用到的源列或整列 `VARIANT`，并直接利用该列上的 Zone Map、Bloom 索引和全文倒排索引进行裁剪；可在 `EXPLAIN` 的 `TableScan` 节点下通过 `stored columns: [...]` 查看命中的计算列。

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

-- 自动改读 `logistic_type` 和 `gmv`，不再读取 `shipping` 列
EXPLAIN
SELECT order_id, price * quantity
FROM orders
WHERE TRY_CAST(shipping['LOGISTIC_TYPE']::VARCHAR AS VARCHAR) = 'fulfillment';
```

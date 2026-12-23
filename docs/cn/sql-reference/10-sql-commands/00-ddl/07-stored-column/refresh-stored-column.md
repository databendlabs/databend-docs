---
title: REFRESH STORED COLUMN
sidebar_position: 3
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

新写入的数据会自动计算并保存 `STORED` 存储计算列。对于通过 [`ALTER TABLE ... ADD COLUMN ... STORED`](alter-stored-column.md) 在线新增的列，可使用 `REFRESH STORED COLUMN` 分批回填存量历史数据，全程无需重写原表数据文件。

## 语法

```sql
REFRESH STORED { COLUMN | COLUMNS } [ <col1> [ , <col2> ... ] ]
{ ON | FOR } [ <catalog>. ][ <database>. ]<table_name>
[ WHERE <expr> ]
[ LIMIT <n> ]
```

## 参数与返回值

| 项 | 说明 |
|----|------|
| `<col1>, <col2>, ...` | 可选，指定要回填的一个或多个 `STORED` 列；省略时在一次扫描中一并回填表上所有尚未完成的 `STORED` 列。 |
| `WHERE <expr>` | 可选，按过滤条件优先回填指定分区或近期热数据（如 `WHERE event_date >= '2026-01-01'`）。 |
| `LIMIT <n>` | 可选，限制单次运行最多处理的数据块数量，便于在大表上分批执行；省略时一次处理全部匹配数据。 |
| **返回值（`refreshed_blocks`）** | 本次完成回填的数据块数。已回填的数据会自动跳过；全部回填完毕后返回 `0`。 |

:::tip
当某个 `STORED` 列的历史数据全部回填完成后，匹配该表达式的查询会自动启用[透明表达式改写](create-stored-column.md#transparent-expression-rewrite)。
:::

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 回填目标表上的 `STORED` 计算列。 |

## 示例

### 优先回填热数据并分批推进

```sql
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 1) 优先回填近期热数据
REFRESH STORED COLUMN user_tier ON events WHERE event_date >= '2026-01-01';

-- 2) 分批回填早期历史数据，重复执行直至返回 0
REFRESH STORED COLUMN user_tier ON events LIMIT 1000;
```

### 多列合并回填

```sql
ALTER TABLE orders ADD COLUMN store_id VARCHAR AS (item['STORE_ID']::VARCHAR) STORED;
ALTER TABLE orders ADD COLUMN gmv DECIMAL(18, 2) AS (price * quantity) STORED;

-- 一次扫描同时完成多个 STORED 列的回填
REFRESH STORED COLUMNS store_id, gmv ON orders;
```

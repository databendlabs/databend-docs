---
title: REFRESH STORED COLUMN
sidebar_position: 3
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.979"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Databend 会为新写入的数据自动物化 `STORED` 存储计算列。通过 [`ALTER TABLE ... ADD COLUMN ... STORED`](alter-stored-column.md) 以 0-IO 秒级添加列后，使用 `REFRESH STORED COLUMN` 将历史 Parquet Fuse 数据块增量物化到旁路列组文件（`_cg/`）及配对 Bloom 索引中——**全程不重写原始基线 Parquet 文件**。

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
| `<col1>, <col2>, ...` | 可选，指定要刷新的一个或多个 `STORED` 计算列；省略时在单次扫描中一并刷新表上所有未物化的 `STORED` 列。 |
| `WHERE <expr>` | 可选，按表列谓词优先回填指定分区或近期热数据（如 `WHERE event_date >= '2026-01-01'`），或在表无同名用户列时通过 `WHERE segment_location = '<path>'` / `WHERE block_location = '<path>'` 定向刷新指定元数据路径。 |
| `LIMIT <n>` | 可选，限制单次运行最多回填的未物化**数据块（Block）**数量；省略时处理全部匹配块。 |
| **返回值（`refreshed_blocks`）** | 返回单行 `UInt64`，表示本次刷新的数据块数。已物化的块会自动跳过；全部回填完成后返回 `0`。 |

:::note
- 适用于 Parquet Fuse 表（行导向 Segment）。旁路追加不会向 `CHANGE_TRACKING` Stream 产生重复变更记录，且会自动合并附属列组使单块最多保持 `4` 个文件（后续 `RECLUSTER` 或 `COMPACT` 时归并为单一 Parquet 文件）。
- 当某 `STORED` 列的全部数据块均物化完成后，匹配其表达式的查询会自动启用[透明表达式改写](create-stored-column.md#transparent-expression-rewrite)。
:::

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 刷新目标表上的 `STORED` 计算列。 |

## 示例

### 热数据优先与分批回填

```sql
-- 纯元数据秒级新增 STORED 计算列
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 1) 优先物化近期热数据
REFRESH STORED COLUMN user_tier ON events WHERE event_date >= '2026-01-01';

-- 2) 按批次限流回填早期冷数据块，重复执行直至 refreshed_blocks 返回 0
REFRESH STORED COLUMN user_tier ON events LIMIT 1000;
```

### 多列单次合并回填

```sql
ALTER TABLE orders ADD COLUMN store_id VARCHAR AS (item['STORE_ID']::VARCHAR) STORED;
ALTER TABLE orders ADD COLUMN gmv DECIMAL(18, 2) AS (price * quantity) STORED;

-- 一次扫描同时计算并写入两列到同一旁路列组
REFRESH STORED COLUMNS store_id, gmv ON orders;
```

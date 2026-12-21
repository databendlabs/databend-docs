---
title: 存储计算列（Stored Column）
sidebar_label: 存储计算列
sidebar_position: 4
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='COMPUTED COLUMN'/>

`STORED` 存储计算列可将高频访问的 `VARIANT` 字段或确定性标量表达式持久化为强类型列存数据——支持在线大表毫秒级 `0`-IO 加列、旁路增量回填、二级索引挂载以及免改业务 SQL 的透明查询加速。

## 适用场景

- **`EXPLAIN ANALYZE` 提示重度 `VARIANT` 扫描的慢查询**：查询只用到宽 JSON 中的少数核心字段，导致 `TableScan` 输出 `variant bytes read: ... (>= 50% of scan read; consider VIRTUAL or STORED columns)`。
- **不改现有 BI 报表与应用代码直接提速**：保留原有的 `payload['user_tier']::VARCHAR = 'enterprise'` 或 `price * qty` 查询写法，通过透明表达式改写自动路由至 `STORED` 列并跳过原始 `VARIANT` 列。
- **为派生字段构建二级索引或聚簇键**：需要对提取出的 JSON 属性或计算表达式（如 `LOWER(email)`、金额指标、`ARRAY` Lambda）配置强类型约束、Bloom/Zone Map 裁剪、`CLUSTER BY` 或全文/Ngram 索引。

## 快速上手

```sql
-- 1. 用 EXPLAIN ANALYZE 定位宽 VARIANT 扫描慢查询
EXPLAIN ANALYZE
SELECT
  TRY_CAST(payload['region']::VARCHAR AS VARCHAR) AS region,
  count(*) AS orders,
  sum(TRY_CAST(payload['price']::VARCHAR AS DECIMAL(18, 2)) * TRY_CAST(payload['qty']::VARCHAR AS BIGINT)) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND TRY_CAST(payload['user_tier']::VARCHAR AS VARCHAR) = 'enterprise'
GROUP BY region;
-- TableScan 提示：
-- variant bytes read: 17.95 GiB (97.6% of scan read; consider VIRTUAL or STORED columns)

-- 2. 在线秒级添加强类型 STORED 计算列（0-IO 纯元数据操作）
ALTER TABLE events ADD COLUMN region VARCHAR
  AS (TRY_CAST(payload['region']::VARCHAR AS VARCHAR)) STORED;
ALTER TABLE events ADD COLUMN user_tier VARCHAR
  AS (TRY_CAST(payload['user_tier']::VARCHAR AS VARCHAR)) STORED;
ALTER TABLE events ADD COLUMN line_amount DECIMAL(18, 2)
  AS (TRY_CAST(payload['price']::VARCHAR AS DECIMAL(18, 2)) * TRY_CAST(payload['qty']::VARCHAR AS BIGINT)) STORED;

-- 3. 优先回填近期热分区，再按批次限流回填历史块直至返回 0
REFRESH STORED COLUMNS region, user_tier, line_amount ON events WHERE event_date >= '2026-01-01';
REFRESH STORED COLUMNS region, user_tier, line_amount ON events LIMIT 1000;

-- 4. 原封不动重跑第 1 步业务 SQL，自动改写至 STORED 列并跳过 `payload` 读取
EXPLAIN
SELECT
  TRY_CAST(payload['region']::VARCHAR AS VARCHAR) AS region,
  count(*) AS orders,
  sum(TRY_CAST(payload['price']::VARCHAR AS DECIMAL(18, 2)) * TRY_CAST(payload['qty']::VARCHAR AS BIGINT)) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND TRY_CAST(payload['user_tier']::VARCHAR AS VARCHAR) = 'enterprise'
GROUP BY region;
```

```text
└── TableScan
    ├── table: default.default.events
    ├── output columns: [event_date (#1), region (#3), line_amount (#5)]
    ├── pruning stats: [segments: <range pruning: 48 to 6>, blocks: <range pruning: 620 to 74, bloom pruning: 74 to 9>]
    ├── push downs: [filters: [events.event_date (#1) >= '2026-01-01', events.user_tier (#4) = 'enterprise'], limit: NONE]
    └── stored columns: [line_amount, region, user_tier]
```

## 二级索引与列演进

- **`STORED` 列与自动虚拟列选型**：上游 JSON 结构频繁变动、即席探索路径多时使用零 DDL 的[虚拟列](./01-virtual-column.md#virtual-column-vs-stored-computed-column)；固定的高频过滤/关联/聚合键、复合计算表达式及二级索引场景使用 `STORED` 列。
- **构建二级索引**：历史块回填完成后，可直接在 `STORED` 列上创建[全文倒排索引](./03-fulltext-index.md)或 [Ngram 索引](./ngram-index.md)（如 `CREATE INVERTED INDEX idx_tier ON events(user_tier)`）。
- **原地转为普通可写列**：未开启 `CHANGE_TRACKING = true` 时，执行 `ALTER TABLE events MODIFY COLUMN user_tier DROP STORED` 可将已全量物化的 `STORED` 列原地转为常规可写列。

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) | 建表时定义 `STORED` 存储计算列，并启用透明表达式改写 |
| [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) | 以 `0`-IO 纯元数据方式新增、原地转换（`DROP STORED`）或删除 `STORED` 列 |
| [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) | 在线增量回填历史数据块（支持 `WHERE` 热数据优先与 `LIMIT` 分批） |

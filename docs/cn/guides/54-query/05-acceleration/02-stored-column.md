---
title: 存储计算列（Stored Column）
sidebar_label: 存储计算列
sidebar_position: 4
---

import EEFeature from '@site/src/components/EEFeature';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<EEFeature featureName='COMPUTED COLUMN'/>

`STORED` 存储计算列在写入时将高频 `VARIANT` 字段或确定性标量表达式物化为强类型列存——降低扫描 I/O、支持挂载二级索引，并免改业务 SQL 透明加速查询。

## 适用场景

- **重度 `VARIANT` 扫描**：`EXPLAIN ANALYZE` 提示 `variant bytes read >= 50%`，查询只读宽 JSON 中的少数热点字段。
- **免改 SQL 透明提速**：自动将现有表达式（`payload['user_tier']::VARCHAR`、`price * qty`）路由至强类型列并跳过原始 `VARIANT` 列。
- **定向 JSON 全文检索**：仅把需检索的文本字段提取为 `STRING` 类型的 `STORED` 列并挂载 `INVERTED INDEX`，避免对整列宽 `VARIANT` 建索引。

## 1. 加速 `VARIANT` 与表达式查询

```sql
-- 1. 用 EXPLAIN ANALYZE 定位宽 VARIANT 扫描慢查询
-- TableScan 提示：variant bytes read: 17.95 GiB (97.6% of scan read; consider VIRTUAL or STORED columns)
EXPLAIN ANALYZE
SELECT
  payload['region']::VARCHAR AS region,
  SUM(TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND payload['user_tier']::VARCHAR = 'enterprise'
GROUP BY region;

-- 2. 在线添加 STORED 列（0-IO 纯元数据操作；新写入自动同步物化）
ALTER TABLE events ADD COLUMN event_region VARCHAR        AS (payload['region']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN user_tier    VARCHAR        AS (payload['user_tier']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN amount       DECIMAL(18, 2) AS (TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) STORED;

-- 3. 一次性回填历史数据块（热分区优先，再分批执行直至返回 0）
REFRESH STORED COLUMNS event_region, user_tier, amount ON events WHERE event_date >= '2026-01-01';
REFRESH STORED COLUMNS event_region, user_tier, amount ON events LIMIT 1000;

-- 4. 原 SQL 一字不改重跑——EXPLAIN 命中 `stored columns` 并跳过 `payload` 读取
EXPLAIN
SELECT
  payload['region']::VARCHAR AS region,
  SUM(TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND payload['user_tier']::VARCHAR = 'enterprise'
GROUP BY region;
```

```text
└── TableScan
    ├── output columns: [event_region (#2), amount (#4)]
    ├── pruning stats: [segments: <range pruning: 48 to 6>, blocks: <range pruning: 620 to 74, bloom pruning: 74 to 9>]
    ├── push downs: [filters: [events.event_date (#0) >= '2026-01-01' and events.user_tier (#3) = 'enterprise']]
    └── stored columns: [amount, event_region, user_tier]
```

## 2. 基于 `STORED` 列构建全文索引

从宽 `VARIANT` 列中仅提取待检索的文本字段作为 `STRING` 类型的 `STORED` 列，并单独为其创建[全文倒排索引（`INVERTED INDEX`）](./03-fulltext-index.md)。

<Tabs>
<TabItem value="new-table" label="新建表" default>

```sql
-- 1. 建表定义 STORED 文本列，并挂载全文索引
CREATE TABLE products (
  id      BIGINT  NOT NULL,
  payload VARIANT NOT NULL,
  title   STRING  AS (payload['title']::STRING) STORED
);

CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. 新写入自动同步物化 `title` 并构建索引（无需 REFRESH）
INSERT INTO products (id, payload) VALUES
  (1001, PARSE_JSON('{"title": "Wireless Noise Cancelling Headphones", "brand": "Acme"}')),
  (1002, PARSE_JSON('{"title": "USB-C Mechanical Keyboard", "brand": "Acme"}')),
  (1003, PARSE_JSON('{"title": "Noise Cancelling Earbuds Pro", "brand": "Beta"}'));

-- 3. 直接用原始 JSON 表达式或 STORED 列执行 MATCH / QUERY 与 BM25 SCORE() 排序
-- MATCH(payload['title']::STRING, ...) 自动透明改写命中 `idx_products_title` 并跳过 `payload` 扫描
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;

SELECT id, title
FROM products
WHERE QUERY('title:(+Noise -Earbuds)');
```

</TabItem>
<TabItem value="existing-table" label="存量表在线补建">

```sql
-- 1. 0-IO 在线新增 STORED 列并创建全文索引
ALTER TABLE products ADD COLUMN title STRING AS (payload['title']::STRING) STORED;
CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. 一次性回填历史块（必须先刷新 STORED 列，再刷新全文索引）
REFRESH STORED COLUMN title ON products;
REFRESH INVERTED INDEX idx_products_title ON products;

-- 3. 后续新写入自动同步物化与建索引；原 MATCH(<expr>, ...) 业务 SQL 无需修改即可命中索引
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;
```

</TabItem>
</Tabs>

:::tip
`MATCH(payload['title']::STRING, ...)` 会自动透明改写至已建索引的 `STORED` 列 `title` 并跳过读取 `payload`（直接传列名 `MATCH(title, ...)` 效果一致）。`QUERY('title:...')` 解析的是查询语法字符串，请在 `QUERY` 中使用 `STORED` 列名 `title`。存量表历史回填必须先执行 `REFRESH STORED COLUMN`，再执行 `REFRESH INVERTED INDEX`。
:::

## 注意事项

- **新写入无需定时刷新**：`INSERT`、`COPY INTO`、`MERGE`、`UPDATE` 写入时自动物化 `STORED` 列并同步更新索引；仅存量表 `ALTER TABLE ADD COLUMN` 后需一次性 `REFRESH`。
- **与虚拟列选型**：动态 JSON 即席探索用[虚拟列](./01-virtual-column.md#virtual-column-vs-stored-computed-column)；固定热点字段、复合表达式及二级索引（[全文索引](./03-fulltext-index.md)、[Ngram 索引](./ngram-index.md)）用 `STORED` 列。
- **从自动虚拟列平滑迁移**：执行 `ALTER TABLE <table> SET OPTIONS (enable_virtual_column = false)` 关闭自动虚拟列并回填 `STORED` 列后，可执行 [`VACUUM VIRTUAL COLUMN FROM <table>`](/sql/sql-commands/maintenance/vacuum-all) 在元数据层卸载历史 `_vb_v2` 旁路文件，无需重写基础 Parquet 数据块。
- **原地转为普通列**：全量回填且 `CHANGE_TRACKING = false` 时，可执行 `ALTER TABLE <table> MODIFY COLUMN <col> DROP STORED` 原地转为常规可写列。

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) | 建表时定义 `STORED` 存储计算列 |
| [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) | 在线新增（`0`-IO）、原地转换（`DROP STORED`）或删除 `STORED` 列 |
| [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) | 在线回填历史数据块（支持 `WHERE` 与 `LIMIT`） |
| [`CREATE INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/create-inverted-index) | 在 `STRING` / `VARIANT` 类型的 `STORED` 列上创建全文索引 |

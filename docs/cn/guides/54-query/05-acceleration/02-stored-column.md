---
title: 存储计算列（Stored Column）
sidebar_label: 存储计算列
sidebar_position: 4
---

import EEFeature from '@site/src/components/EEFeature';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<EEFeature featureName='COMPUTED COLUMN'/>

存储计算列（`STORED`）会在数据写入时预先算好高频 JSON 字段或计算表达式并独立按列存储——既能大幅减少扫描数据量、支持建立二级索引，又能在不改动原有 SQL 的前提下自动加速查询。

## 适用场景

- **宽 JSON 局部字段查询**：查询只用到大段 JSON 中的少数字段（例如 `EXPLAIN ANALYZE` 提示 `variant bytes read >= 50%`）。
- **不改 SQL 自动提速**：原有查询中的表达式（如 `payload['user_tier']::VARCHAR`、`price * qty`）会自动改读存储计算列，不再扫描整列 JSON。
- **JSON 单字段全文检索**：只将需要检索的文本字段抽成 `STRING` 存储计算列并建立全文索引，避免对整个 `VARIANT` 列建索引。

## 1. 加速 JSON 与表达式查询

```sql
-- 1. 定位扫描整列 VARIANT 的慢查询
EXPLAIN ANALYZE
SELECT
  payload['region']::VARCHAR AS region,
  SUM(TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND payload['user_tier']::VARCHAR = 'enterprise'
GROUP BY region;

-- 2. 在线添加 STORED 列（立即生效，后续新写入自动计算落盘）
ALTER TABLE events ADD COLUMN event_region VARCHAR        AS (payload['region']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN user_tier    VARCHAR        AS (payload['user_tier']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN amount       DECIMAL(18, 2) AS (TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) STORED;

-- 3. 一次性回填历史数据（可先回填近期热数据，再按批处理完剩余数据直至返回 0）
REFRESH STORED COLUMNS event_region, user_tier, amount ON events WHERE event_date >= '2026-01-01';
REFRESH STORED COLUMNS event_region, user_tier, amount ON events LIMIT 1000;

-- 4. 原 SQL 一字不改直接重跑——查询自动改读 STORED 列并跳过 `payload`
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

## 2. 在 `STORED` 列上建立全文索引

把 JSON 中需要检索的文本字段定义为 `STRING` 存储计算列，再单独为该列创建[全文倒排索引](./03-fulltext-index.md)。

<Tabs>
<TabItem value="new-table" label="新建表" default>

```sql
-- 1. 建表时定义 STORED 文本列，并创建全文索引
CREATE TABLE products (
  id      BIGINT  NOT NULL,
  payload VARIANT NOT NULL,
  title   STRING  AS (payload['title']::STRING) STORED
);

CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. 新写入会自动计算 `title` 并同步更新索引
INSERT INTO products (id, payload) VALUES
  (1001, PARSE_JSON('{"title": "Wireless Noise Cancelling Headphones", "brand": "Acme"}')),
  (1002, PARSE_JSON('{"title": "USB-C Mechanical Keyboard", "brand": "Acme"}')),
  (1003, PARSE_JSON('{"title": "Noise Cancelling Earbuds Pro", "brand": "Beta"}'));

-- 3. 使用 MATCH（写原表达式或列名均可）或 QUERY 检索，并按 SCORE() 相关性排序
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;

SELECT id, title
FROM products
WHERE QUERY('title:(+Noise -Earbuds)');
```

</TabItem>
<TabItem value="existing-table" label="存量表在线加索引">

```sql
-- 1. 在线新增 STORED 列并创建全文索引
ALTER TABLE products ADD COLUMN title STRING AS (payload['title']::STRING) STORED;
CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. 一次性回填历史数据（先回填 STORED 列，再回填全文索引）
REFRESH STORED COLUMN title ON products;
REFRESH INVERTED INDEX idx_products_title ON products;

-- 3. 后续写入自动建索引，原有 MATCH(...) 查询无需改动
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;
```

</TabItem>
</Tabs>

:::tip
`MATCH()` 既可传入 `STORED` 列名（`MATCH(title, ...)`），也可直接保留原表达式（`MATCH(payload['title']::STRING, ...)`）；`QUERY('title:...')` 则需填写 `STORED` 列名。存量表回填时，请先执行 `REFRESH STORED COLUMN`，再执行 `REFRESH INVERTED INDEX`。
:::

## 使用要点

- **新写入自动维护**：`INSERT`、`COPY INTO`、`MERGE`、`UPDATE` 写入时会自动计算列值并同步更新索引；只有给存量表新增列后才需执行一次 `REFRESH`。
- **与虚拟列如何选型**：JSON 结构经常变化、临时探索查询多时选[虚拟列](./01-virtual-column.md#virtual-column-vs-stored-computed-column)；查询字段固定、涉及计算表达式或需要建二级索引（[全文索引](./03-fulltext-index.md)、[Ngram 索引](./ngram-index.md)）时选 `STORED` 列。
- **转为普通列**：历史数据回填完成后，可通过 `ALTER TABLE <table> MODIFY COLUMN <col> DROP STORED` 将其转为普通可写列。

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) | 建表时定义 `STORED` 存储计算列 |
| [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) | 在线新增、转为普通列（`DROP STORED`）或删除 `STORED` 列 |
| [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) | 在线回填历史数据（支持 `WHERE` 与 `LIMIT`） |
| [`CREATE INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/create-inverted-index) | 在 `STRING` 或 `VARIANT` 类型的 `STORED` 列上创建全文索引 |

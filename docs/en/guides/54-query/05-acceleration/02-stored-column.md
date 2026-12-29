---
title: Stored Column
sidebar_label: Stored Column
sidebar_position: 4
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

<EEFeature featureName='COMPUTED COLUMN'/>

`STORED` computed columns precompute hot `VARIANT` fields or scalar expressions on write and store them as typed columns—reducing scan I/O, supporting secondary indexes, and accelerating existing SQL automatically.

## When to Use

- **Selective `VARIANT` queries**: Queries read only a few fields from wide JSON rows (for example, when `EXPLAIN ANALYZE` reports `variant bytes read >= 50%`).
- **Zero-change SQL speedup**: Speed up existing expressions (`payload['user_tier']::VARCHAR`, `price * qty`) without modifying application queries.
- **Full-text search on a JSON field**: Index a single text field extracted into a `STRING` `STORED` column instead of indexing the entire `VARIANT` column.

## 1. Accelerate `VARIANT` & Expression Queries

```sql
-- 1. Identify a query that scans a wide VARIANT column
EXPLAIN ANALYZE
SELECT
  payload['region']::VARCHAR AS region,
  SUM(TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND payload['user_tier']::VARCHAR = 'enterprise'
GROUP BY region;

-- 2. Add STORED columns online (completes immediately; new writes populate automatically)
ALTER TABLE events ADD COLUMN event_region VARCHAR        AS (payload['region']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN user_tier    VARCHAR        AS (payload['user_tier']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN amount       DECIMAL(18, 2) AS (TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) STORED;

-- 3. Backfill historical data in one scan (optionally filter a recent window first)
OPTIMIZE TABLE events REFRESH WHERE event_date >= '2026-01-01';
OPTIMIZE TABLE events REFRESH;

-- 4. Run the original SQL unchanged—Databend reads the STORED columns and skips `payload`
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

## 2. Full-Text Index on a `STORED` Column

Extract a searchable text field from a `VARIANT` column into a `STRING` `STORED` column, then create an [`INVERTED INDEX`](./03-fulltext-index.md) on that column.

<Tabs>
<TabItem value="new-table" label="New Table" default>

```sql
-- 1. Create a table with a STORED text column and a full-text index
CREATE TABLE products (
  id      BIGINT  NOT NULL,
  payload VARIANT NOT NULL,
  title   STRING  AS (payload['title']::STRING) STORED
);

CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. New writes populate `title` and update the index automatically
INSERT INTO products (id, payload) VALUES
  (1001, PARSE_JSON('{"title": "Wireless Noise Cancelling Headphones", "brand": "Acme"}')),
  (1002, PARSE_JSON('{"title": "USB-C Mechanical Keyboard", "brand": "Acme"}')),
  (1003, PARSE_JSON('{"title": "Noise Cancelling Earbuds Pro", "brand": "Beta"}'));

-- 3. Search with MATCH (original expression or STORED column) or QUERY, ranked by SCORE()
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;

SELECT id, title
FROM products
WHERE QUERY('title:(+Noise -Earbuds)');
```

</TabItem>
<TabItem value="existing-table" label="Existing Table">

```sql
-- 1. Add the STORED column online and create the full-text index
ALTER TABLE products ADD COLUMN title STRING AS (payload['title']::STRING) STORED;
CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. Backfill the STORED column and full-text index together in one scan
OPTIMIZE TABLE products REFRESH;

-- 3. Future writes index automatically; existing MATCH(...) queries work unchanged
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;
```

</TabItem>
</Tabs>

:::tip
`MATCH()` accepts either the `STORED` column (`MATCH(title, ...)`) or its source expression (`MATCH(payload['title']::STRING, ...)`). `QUERY('title:...')` uses the `STORED` column name. On existing tables, `OPTIMIZE TABLE <table> REFRESH` backfills `STORED` columns and secondary indexes together in one pass.
:::

## Key Notes

- **Automatic updates on write**: `INSERT`, `COPY INTO`, `MERGE`, and `UPDATE` populate `STORED` columns and update indexes automatically; `REFRESH` is only needed once for historical data after `ALTER TABLE ADD COLUMN`.
- **Stored vs. Virtual**: Use [Virtual Columns](./01-virtual-column.md#virtual-column-vs-stored-computed-column) when JSON fields change frequently; use `STORED` columns for stable hot fields, expressions, and secondary indexes ([Full-Text](./03-fulltext-index.md), [Ngram](./ngram-index.md)).
- **Convert to a regular column**: Once historical data is backfilled, run `ALTER TABLE <table> MODIFY COLUMN <col> DROP STORED` to turn a `STORED` column into a writable column.

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) | Define `STORED` columns when creating a table |
| [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) | Add, convert (`DROP STORED`), or drop a `STORED` column |
| [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) | Backfill historical data online (`WHERE` and `LIMIT` supported) |
| [`CREATE INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/create-inverted-index) | Create a full-text index on a `STRING` or `VARIANT` `STORED` column |
